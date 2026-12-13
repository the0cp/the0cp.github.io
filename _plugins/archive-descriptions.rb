# frozen_string_literal: true

# Archives and paginated home pages are created by Jekyll after reading front matter.
Jekyll::Hooks.register :site, :pre_render do |site|
  site.pages.each do |page|
    if page.pager && page.pager.page > 1
      page.data["description"] = "Page #{page.pager.page} of #{page.pager.total_pages}. #{page.data['description']}"
      next
    end

    next unless page.is_a?(Jekyll::Archives::Archive) && %w[tag category].include?(page.type)
    next if page.data["description"]

    topic = page.type == "tag" ? "tagged #{page.title}" : "in the #{page.title} category"
    title = page.posts.first.data.fetch("title")
    page.data["description"] = if page.posts.one?
      "Read “#{title}” #{topic}."
    else
      "Browse #{page.posts.size} articles #{topic}, including “#{title}”."
    end
  end
end
