---
title: Linux, C | Bing Backgrounds Getter 
tags: [C/C++, Linux]
categories: [C/C++]
description: Linux C Program which automatically downloads and sets wallpapers from bing.com
author: the0cp
---

## Linux, Bing...

​	It's a program written by C, it will automatically download and set wallpaper for you on Linux!

## How does it works

​	It will download a XML file contains the API of www.bing.com, and then, I parse the file to obtain the full URL-path of the daily wallpaper. Finally, the wallpaper will be download and set as the background.

## Details

Development environment:

* Linux 5.7.0	amd64	x86_64

* MATE 1.24.0

* gcc version 9.3.0 (Debian 9.3.0-15) 

* curl 7.72.0 (x86_64-pc-linux-gnu)

* libxml2

* vim

  ---

  ​	So, how Linux download files with C? There's no `URLDownloadToFile()`, but we have a stronger tool -- ***curl***. After installing the libcurl package for C, we can use it to download the files.

  Install libcurl:

  ```shell
  $ sudo apt-get update 
  $ sudo apt-get install curl 
  $ sudo apt-get install libcurl4-openssl-dev
  ```

  Download with curl:

  ```c
  /*
  *#include <curl/curl.h>
  *remember this!!!
  */
  
  curlXml = curl_easy_init();
  if (curlXml)
  {
      fpXml = fopen(xmlName, "wb");
      curl_easy_setopt(curlXml, CURLOPT_URL, xml_url);
      curl_easy_setopt(curlXml, CURLOPT_WRITEFUNCTION, write_data);
      curl_easy_setopt(curlXml, CURLOPT_WRITEDATA, fpXml);
      curl_easy_setopt (curlXml, CURLOPT_NOPROGRESS, 0);  
      resXml = curl_easy_perform(curlXml);
      curl_easy_cleanup(curlXml);
      fclose(fpXml);
  }
  ```

  ​	After it, another big problem, how to parse the XML? I tried *`tinyxml`*, but such foolish thing even can hardly be installed on my lovely Linux! Then I find another easier way, ***`libxml`***. With the help of APT, I easily installed `libxml`, next I learned how to use it.

  Install libxml:

  ```shell
  $ sudo apt-get install libxml2
  $ sudo apt-get install libxml2-dev
  ```

   Here's the example:

  ```c
  /*
  *#include <libxml/tree.h>
  *#include <libxml/parser.h>
  *remember this!!!
  */
  
  xmlDocPtr pdoc = NULL;
  xmlNodePtr proot = NULL;
  xmlNodePtr pcur = NULL;
    
  xmlKeepBlanksDefault(0); //Blanks may be parse as a node
  pdoc = xmlReadFile(xmlName, "UTF-8", XML_PARSE_RECOVER);
  
  if (pdoc == NULL)
  {
      printf(RED"ERROR:cannot open xml!!!\n");
     	exit(1);
  }
  
  proot = xmlDocGetRootElement(pdoc);
  
  if(proot == NULL)
  {
      printf(RED"ERROR: Xml is empty!!!\n");
     	exit(1);
  }
  
  pcur = proot -> xmlChildrenNode;
  
  while (pcur != NULL)
  {
      if (!xmlStrcmp(pcur->name, BAD_CAST("image")))
      {
          xmlNodePtr nptr=pcur->xmlChildrenNode;
        	while (pcur != NULL)
        	{
              if (!xmlStrcmp(nptr->name, BAD_CAST("url")))
              {       
          		urlPart = XML_GET_CONTENT(nptr->xmlChildrenNode);
          		printf("URL part: %s", urlPart);
          		break;
              }
          	nptr = nptr -> next;
          }
      }
      pcur = pcur -> next;
  }
  
  xmlFreeDoc(pdoc);
  xmlCleanupParser();
  xmlMemoryDump();
  printf("<Parse Done!!!>\n");
  ```

  ​	***`curl`*** again!!! The wallpaper successfully downloaded!!!

  ---

  ## Finally, how to set wallpapers...

  ![Set Backgrounds](/assets/img/blog/linux-bingbg/appearance.png){: width="751" height="199"}

  ​	I promise, I won't let you set backgrounds like that, you won't need to open your control center - Look and Feel - Appearance. We use ***`gsettings`***.

  ```shell
  gsettings set org.mate.background picture-filename picUri
  ```

  ​	Gnome 3 is supported too:

  ```shell
  gsettings set org.gnome.desktop.background picture-uri picUri
  ```

  ### It support:

  * Gnome 3 test on latest Ubuntu (ubuntu-20.04.1-desktop-amd64)
  * MATE test on Debian 10
  * ***Xfce isn't supported now***
  * You can just store the wallpaper, if you don't want to change your backgrounds

  ---

  ## Source code

  * You can find the source code on my [Github](https://www.github.com/theodorecooper/).
  
  * <u>--- ~~Star & Fork me~~ ---</u>
  
  * Give me advice: ccooperr2005@gmail.com
  
  * Donate (Bitcoin) :
  
    zpub6maNAHkLN2gfztxLDnKVjJASMk1Ra5DgdF2yGSTov7VXUn3Eijusyye89aKSwZWxrRas4QJnVtwXKEzdpKhTMSgiXF9RuK6AMm6w3V4jnMr
  
    : )
  
  ### Compile & Build the code

  ```shell
  $ git clone https://github.com/theodorecooper/Linux-Bing-Backgrounds-Getter.git
  $ cd Linux-Bing-Backgrounds-Getter
  $ make
  $ ./bingbg
  ```
  
  

