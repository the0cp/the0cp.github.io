# frozen_string_literal: true

Jekyll::Hooks.register :posts, :post_init do |post|
  # Use a "Skip-Lastmod: true" trailer for site-wide maintenance commits.
  command = [
    "git", "log", "-2", "--format=%ai", "--invert-grep", "--grep=^Skip-Lastmod: true$",
    "--", post.relative_path
  ]
  dates = IO.popen(command, chdir: post.site.source, &:readlines)
  post.data["last_modified_at"] = dates.first.chomp if dates.size == 2
end
