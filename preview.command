#!/bin/zsh
# Double-click to open the site's local preview, with the "Edit text" button.
# Close the Terminal window (or press Ctrl+C) to stop it.
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/opt/ruby/bin:$PATH"
if curl -s -o /dev/null http://localhost:4000/; then
    echo "The preview is already running."
    open http://localhost:4000/
    exit 0
fi
bundle exec jekyll serve --livereload --open-url
