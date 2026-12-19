source "https://rubygems.org"

# GitHub Pages builds this site with Jekyll 3.10; match it locally.
# (The official "github-pages" gem doesn't install on Ruby 4 yet.)
gem "jekyll", "~> 3.10"
gem "liquid", ">= 4.0.4"   # 4.0.3 crashes on Ruby 3.2+
gem "webrick"              # needed by `jekyll serve`
gem "kramdown-parser-gfm"

# Standard libraries newer Ruby versions no longer bundle but Jekyll 3 still loads
gem "csv"
gem "base64"
gem "bigdecimal"
gem "logger"
gem "ostruct"
