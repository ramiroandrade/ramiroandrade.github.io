# Edit mode: change the text of a page from the page itself, in the local preview only.
#
# While `jekyll serve` runs, every text on a page gets a number (data-edit) and the page loads
# edit_mode.js, which shows the "Edit text" button. Saving sends the new texts here, and they are
# written into the page's own HTML file. Texts can also be added to the main column or to a list, and deleted.
#
# It never reaches the live site: GitHub Pages doesn't run custom plugins, and `jekyll build` skips it.
require "cgi"
require "digest"
require "json"
require "uri"

module EditMode
  INLINE = %w(a abbr b br cite code em i mark small span strong sub sup time u).freeze
  VOID   = %w(area base br col embed hr img input link meta source track wbr).freeze
  SKIP   = %w(button iframe picture script select style svg textarea video).freeze
  LOCAL  = %w(localhost 127.0.0.1 [::1]).freeze
  TAG    = %r{</?[a-zA-Z][a-zA-Z0-9-]*(?:"[^"]*"|'[^']*'|[^'">])*>}m
  TOKEN  = /<!--.*?-->|\{%.*?%\}|\{\{.*?\}\}|#{TAG}/m

  Node = Struct.new(:tag, :open_tag, :start, :inner, :inner_end, :finish, :children, :text, :fixed) do
    # Only text and inline tags inside, so it can be edited as one piece
    def simple?
      !fixed && children.all? { |c| INLINE.include?(c.tag) && c.simple? }
    end

    def class?(*names)
      !(names & open_tag[/\sclass="([^"]*)"/, 1].to_s.split).empty?
    end

    # Part of the main text: a paragraph, a title, a subtitle or a section label
    def block?
      class?(*BLOCKS.values.map(&:last))
    end

    def note?
      open_tag =~ /class="[^"]*\btodo-note\b/
    end
  end

  # What can be added to the main text of a case
  BLOCKS = {
    "paragraph" => %w(p case-study__paragraph),
    "title"     => %w(h2 case-study__h2),
    "subtitle"  => %w(h3 case-study__h3),
    "label"     => %w(p case-study__chapter),
  }.freeze

  class Refused < StandardError; end

  @pages = {}    # path => true, the only files that can be written
  @saves = []    # [path, before, after], for "Undo last save"
  @lock  = Mutex.new

  class << self
    attr_reader :pages

    # The editable texts of a page, in order. `kind` is "text", or "note" for a .todo-note.
    # `block` is the piece of the main text it belongs to: new texts go after it.
    # `item` is its list item, when the list holds only texts.
    def texts(html)
      found = []
      walk([parse(html)], found)
      found.map do |path|
        node = path.last
        note = node.note?
        source = html[node.inner...node.inner_end]
        { :node => node, :kind => note ? "note" : "text", :html => source,
          :hash => Digest::SHA1.hexdigest(source)[0, 12] }.merge(note ? {} : places(path))
      end
    end

    def number(html)
      out = html.dup
      texts(html).each_with_index.reverse_each do |text, i|
        out.insert(text[:node].start + 1 + text[:node].tag.length, %( data-edit="#{i}"))
      end
      out
    end

    def client_data(path, html)
      { :page => path, :version => version(html), :undo => undoable?(path),
        :texts => texts(html).map { |text| client_text(text) } }
    end

    # Places are sent as the number of steps up from the text to that element
    def client_text(text)
      { :kind => text[:kind], :hash => text[:hash], :html => text[:html], :block => text[:block_up], :item => text[:item_up],
        :last => !!text[:last], :removable => !!(text[:item] || text[:block]&.block?) }
    end

    def version(html)
      Digest::SHA1.hexdigest(html)[0, 12]
    end

    def undoable?(path)
      @saves.any? { |saved, _, _| saved == path }
    end

    # Returns the page's new version and the new hash of each text, in the order they were sent
    def save(source, path, edits)
      hashes = {}
      version = change(source, path) do |front, body|
        known = texts(body)
        jobs = edits.map { |edit| [find(known, edit), edit] }
        raise Refused, "The same text was sent twice." if jobs.map(&:first).uniq.length != jobs.length
        changes = jobs.flat_map do |text, edit|
          node = text[:node]
          list = []
          if text[:kind] == "note" || edit["html"]
            html = replacement(body, text, edit)
            list << [node.start, node.finish, html]
            hashes[edit] = texts(html).first&.fetch(:hash)
          else
            hashes[edit] = text[:hash]
          end
          if edit["remove"] && text[:kind] == "text"
            list = [removal(body, text)]
            hashes[edit] = nil
          end
          list + additions(body, text, edit)
        end
        # From the end to the start, so the positions still to come don't move
        whole_lists(body, jobs, changes).sort_by { |start, finish, _| [-start, -finish] }.each do |start, finish, html|
          body[start...finish] = html
        end
        front + body
      end
      { :version => version, :hashes => edits.map { |edit| hashes[edit] } }
    end

    def undo(source, path)
      @lock.synchronize do
        index = @saves.rindex { |saved, _, _| saved == path }
        raise Refused, "There is nothing to undo on this page." unless index
        _, before, after = @saves[index]
        file = File.join(source, path)
        raise Refused, "The file has changed since that save, so it can't be undone." if read(file) != after
        File.binwrite(file, before)
        @saves.delete_at(index)
        { :version => version(split(before).last) }
      end
    end

    def split(content)
      match = Jekyll::Document::YAML_FRONT_MATTER_REGEXP.match(content)
      match ? [match.pre_match + match[0], match.post_match] : ["", content.dup]
    end

    private

    def read(file)
      File.binread(file).force_encoding("UTF-8")
    end

    def change(source, path)
      @lock.synchronize do
        raise Refused, "This page can't be edited." unless @pages[path]
        file = File.join(source, path)
        before = read(file)
        after = yield(*split(before))
        File.binwrite(file, after)
        @saves << [path, before, after]
        version(split(after).last)
      end
    end

    # The text must still be what the page showed. If texts moved, look for the only one that matches
    def find(known, edit)
      text = known[edit["index"].to_i]
      return text if text && text[:hash] == edit["hash"]
      same = known.select { |t| t[:hash] == edit["hash"] }
      raise Refused, "The file changed since you opened this page. Reload it and try again." if same.length != 1
      same.first
    end

    def replacement(body, text, edit)
      node = text[:node]
      return note(body, node, edit) if text[:kind] == "note"

      html = edit["html"].to_s
      check_tags(html, text[:html])
      raise Refused, "A text can't be left empty." if CGI.unescapeHTML(html.gsub(/<[^>]*>/, "")).strip.empty?
      open_tag = html.strip == text[:html].strip ? node.open_tag : without_todo(node.open_tag)
      edges = [text[:html][/\A\s*/], text[:html][/\s*\z/]]
      open_tag + edges[0] + for_file(html.strip) + edges[1] + body[node.inner_end...node.finish]
    end

    # Where new texts can go next to this one
    def places(path)
      node = path.last
      found = {}
      li = path.rindex { |n| n.tag == "li" }
      if li && %w(ol ul).include?(path[li - 1].tag) && (path[li].equal?(node) || path[li].children == [node] && !path[li].text)
        found.update(:item => path[li], :list => path[li - 1], :item_up => path.length - 1 - li, :last => path[li - 1].children.last.equal?(path[li]))
      end
      flow = path.rindex { |n| n.tag == "div" && n.children.any?(&:block?) }
      if flow && flow < path.length - 1 && !path[flow + 1].class?("case-study__navigator")
        found.update(:block => path[flow + 1], :block_up => path.length - 2 - flow)
      end
      found
    end

    def indent(body, node)
      line_start = (body.rindex("\n", node.start - 1) || -1) + 1 if node.start.positive?
      body[(line_start || 0)...node.start][/\A[ \t]*\z/]
    end

    # Takes the whole line when there is nothing else on it
    def cut(body, node)
      space = indent(body, node)
      start = space && node.start > space.length ? node.start - space.length - 1 : node.start
      [start, node.finish, ""]
    end

    def removal(body, text)
      raise Refused, "This text can't be deleted here." unless text[:item] || text[:block]&.block?
      cut(body, text[:item] || text[:block])
    end

    # A list left without items goes away with them
    def whole_lists(body, jobs, changes)
      jobs.map { |text, _| text[:list] }.compact.uniq(&:start).each do |list|
        here = jobs.select { |text, _| text[:list] && text[:list].start == list.start }
        next unless here.count { |_, edit| edit["remove"] } == list.children.length
        next if here.any? { |_, edit| !Array(edit["items"]).empty? }
        changes = changes.reject { |start, finish, _| start >= list.start && finish < list.finish } << cut(body, list)
      end
      changes
    end

    def additions(body, text, edit)
      items = written(edit["items"])
      blocks = Array(edit["blocks"]).reject { |b| b["text"].to_s.strip.empty? }
      raise Refused, "Nothing can be added here." if (!items.empty? && !text[:item]) || (!blocks.empty? && !text[:block])
      list = []
      unless items.empty?
        space = "\n#{indent(body, text[:item])}"
        list << [text[:item].finish, text[:item].finish, items.map { |line| space + list_item(text, line) }.join]
      end
      unless blocks.empty?
        space = "\n#{indent(body, text[:block])}"
        html = blocks.map do |block|
          tag, name = BLOCKS.fetch(block["type"]) { raise Refused, "Unknown kind of text." }
          %(#{"\n" if block["type"] == "label"}#{space}<#{tag} class="#{name}">#{plain(block["text"])}</#{tag}>)
        end
        list << [text[:block].finish, text[:block].finish, html.join]
      end
      list
    end

    # Same tags as the item it follows. If that one starts with a bold name, "Name: text" gets it too
    def list_item(text, line)
      item, node = text.values_at(:item, :node)
      html = plain(line)
      html = html.sub(/\A[^:]{1,80}:(?=\s)/) { |name| "<strong>#{name}</strong>" } if text[:html] =~ /\A\s*<strong>/
      html = "#{node.open_tag}#{html}</#{node.tag}>" unless item.equal?(node)
      "#{item.open_tag}#{html}</li>"
    end

    def written(lines)
      Array(lines).map { |line| line.to_s.strip }.reject(&:empty?)
    end

    def plain(text)
      for_file(CGI.escapeHTML(text.to_s.strip.gsub(/\s+/, " ")).gsub("&#39;", "'").gsub("&quot;", '"'))
    end

    # A note is removed, or replaced with the paragraphs written for it
    def note(body, node, edit)
      lines = written(edit["paragraphs"])
      raise Refused, "Write something, or remove the note." if lines.empty? && !edit["remove"]
      lines.map { |line| %(<p class="case-study__paragraph">#{plain(line)}</p>) }.join("\n#{indent(body, node)}")
    end

    # Only the tags the text already had: this changes words, not markup
    def check_tags(html, original)
      allowed = original.scan(TAG).map { |tag| tidy_tag(tag) }
      raise Refused, "Only the words can be changed here." unless (html.scan(TAG).map { |tag| tidy_tag(tag) } - allowed).empty?
      raise Refused, "Only the words can be changed here." if html.gsub(TAG, "") =~ /<[a-z!\/]/i
    end

    def tidy_tag(tag)
      name = tag[%r!\A</?[a-zA-Z0-9-]+!].downcase
      attributes = tag[name.length..-1].scan(/([^\s"'=<>\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/)
      [name, attributes.map { |key, a, b| [key.downcase, CGI.unescapeHTML(a || b || "")] }.sort]
    end

    def without_todo(open_tag)
      open_tag.sub(/(\s+class=")([^"]*)"/) do
        start = Regexp.last_match(1)
        names = Regexp.last_match(2).split - ["todo"]
        names.empty? ? "" : %(#{start}#{names.join(" ")}")
      end
    end

    # Jekyll would read {{ and {% as code, and the invisible no-break character is easier to spot as a code
    def for_file(html)
      html.gsub(/\{(?=[{%])/, "&#123;").gsub("\u2060", "&#8288;")
    end

    def walk(path, found)
      path.last.children.each do |child|
        next if SKIP.include?(child.tag)
        if child.note? || (child.text && child.simple?)
          found << path + [child]
        else
          walk(path + [child], found)
        end
      end
    end

    def parse(html)
      root = Node.new("", "", 0, 0, html.length, html.length, [], false, false)
      stack = [root]
      position = 0
      while (match = TOKEN.match(html, position))
        stack.last.text ||= html[position...match.begin(0)] =~ /\S/
        token = match[0]
        position = match.end(0)
        if token.start_with?("<!--", "{")
          stack.last.fixed = true
        elsif token.start_with?("</")
          close(stack, token[/[a-zA-Z0-9-]+/].downcase, match.begin(0), position)
        else
          tag = token[/[a-zA-Z0-9-]+/].downcase
          node = Node.new(tag, token, match.begin(0), position, position, position, [], false, SKIP.include?(tag))
          stack.last.children << node
          next if VOID.include?(tag) || token.end_with?("/>")
          stack << node
          position = html.index(%r!</#{tag}!i, position) || html.length if %w(script style).include?(tag)
        end
      end
      # Never closed: not safe to edit as one piece
      stack.drop(1).each { |node| node.fixed = true }
      root
    end

    def close(stack, tag, inner_end, finish)
      index = stack.rindex { |node| node.tag == tag }
      return unless index && index.positive?
      stack.drop(index + 1).each { |node| node.fixed = true }
      stack[index].inner_end = inner_end
      stack[index].finish = finish
      stack.slice!(index..-1)
    end
  end

  module Server
    private

    def boot_or_detach(server, opts)
      source = opts["source"]
      server.mount_proc("/__edit/client.js") do |_, response|
        response["Content-Type"] = "text/javascript; charset=utf-8"
        response["Cache-Control"] = "no-store"
        response.body = File.read(File.join(__dir__, "edit_mode.js"))
      end
      { "save" => :save, "undo" => :undo }.each do |name, action|
        server.mount_proc("/__edit/#{name}") do |request, response|
          response["Content-Type"] = "application/json; charset=utf-8"
          response.body = JSON.generate(EditMode::Server.answer(request, response, source, action))
        end
      end
      super
    end

    # Other websites open in the browser must not be able to write files through this address
    def self.own_page?(request)
      origin = URI.parse(request["Origin"].to_s)
      request.request_method == "POST" &&
        request["Content-Type"].to_s.start_with?("application/json") &&
        LOCAL.include?(origin.host) &&
        "#{origin.host}:#{origin.port}" == request["Host"]
    rescue URI::InvalidURIError
      false
    end

    def self.answer(request, response, source, action)
      unless own_page?(request)
        response.status = 403
        return { :error => "Not allowed." }
      end
      data = JSON.parse(request.body.to_s.dup.force_encoding("UTF-8"))
      action == :save ? EditMode.save(source, data["page"], data["edits"]) : EditMode.undo(source, data["page"])
    rescue Refused => e
      response.status = 409
      { :error => e.message }
    end
  end
end

Jekyll::Hooks.register :pages, :pre_render do |page|
  if page.site.config["serving"] && page.data["layout"] == "default" && page.ext == ".html"
    EditMode.pages[page.path] = true
    page.data["edit_mode"] = EditMode.client_data(page.path, page.content)
    page.content = EditMode.number(page.content)
  end
end

Jekyll::Hooks.register :pages, :post_render do |page|
  if (data = page.data["edit_mode"])
    json = JSON.generate(data).gsub("<", '\u003c')
    page.output = page.output.sub("</body>") do
      %(<script type="application/json" id="edit-mode-data">#{json}</script>\n<script src="/__edit/client.js"></script>\n</body>)
    end
  end
end

require "jekyll/commands/serve"
Jekyll::Commands::Serve.singleton_class.prepend(EditMode::Server)
