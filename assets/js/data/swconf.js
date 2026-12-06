---
layout: compress
permalink: '/:path/swconf.js'
# Note that this file will be fetched by the ServiceWorker, so it will not be cached.
---

const swconf = {
  {% if site.pwa.cache.enabled %}
    cacheName: 'chirpy-{{ "now" | date: "%s" }}',

    {%- comment -%} Resources added to the cache during PWA installation. {%- endcomment -%}
    resources: [
      '{{ "/assets/css/:THEME.css" | replace: ':THEME', site.theme | relative_url }}?v={{ site.time | date: "%s" }}',
      '{{ "/" | relative_url }}',
      {% for tab in site.tabs %}
        '{{- tab.url | relative_url -}}',
      {% endfor %}

      {% assign cache_list = site.static_files | where: 'swcache', true %}
      {% for file in cache_list %}
        '{{ file.path | relative_url }}'{%- unless forloop.last -%},{%- endunless -%}
      {% endfor %}
    ],

    interceptor: {
      {%- comment -%} URLs containing the following paths will not be cached. {%- endcomment -%}
      paths: [
        {% for path in site.pwa.cache.deny_paths %}
          {% unless path == empty %}
            '{{ path | relative_url }}'{%- unless forloop.last -%},{%- endunless -%}
          {% endunless  %}
        {% endfor %}
      ],

      {%- capture excluded_hosts -%}
        {%- case site.comments.provider -%}
          {%- when 'disqus' -%}disqus.com|
          {%- when 'utterances' -%}utteranc.es|
          {%- when 'giscus' -%}giscus.app|
        {%- endcase -%}
        {%- if site.analytics.google.id -%}googletagmanager.com|google-analytics.com|{%- endif -%}
        {%- if site.analytics.goatcounter.id or site.pageviews.provider == 'goatcounter' -%}goatcounter.com|zgo.at|{%- endif -%}
        {%- if site.analytics.cloudflare.id -%}cloudflareinsights.com|{%- endif -%}
        {%- if site.analytics.fathom.id -%}usefathom.com|{%- endif -%}
        {%- if site.analytics.umami.id and site.analytics.umami.domain -%}{{ site.analytics.umami.domain }}|{%- endif -%}
        {%- if site.analytics.matomo.id and site.analytics.matomo.domain -%}{{ site.analytics.matomo.domain }}|{%- endif -%}
      {%- endcapture -%}
      hosts: {{ excluded_hosts | split: '|' | jsonify }}
    },

    purge: false
  {% else %}
    purge: true
  {% endif %}
};
