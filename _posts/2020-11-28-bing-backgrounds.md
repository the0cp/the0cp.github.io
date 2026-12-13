---
title: Windows, C++ - Bing Backgrounds Getter
author: the0cp
date: 2020-11-28 11:33:00
image:
  path: /assets/img/blog/bing-backgrounds/BBG.jpg
  alt: A laptop displaying a Bing landscape wallpaper.
categories: [Qt]
tags: [C/C++, Qt, Windows]
pin: false
description: Get Bing Wallpaper. It's a program written by C++, it will automatically download and set wallpaper for you!
comments: true
---

## How does it works

​	It will download a XML file contains the API of www.bing.com, and then, I use *tinyxml* to parse the file to obtain the full URL-path of the daily wallpaper. Finally, the wallpaper will be download and set as the background.

## Details

Platform: 

- Windows 7
- Visual Studio 2019(Preview)
- Old damn computer & sh*t mouse & dusty keyboard

---

​	What's the local of the wallpaper? After Googling, I get this: ***"https://www.bing.com/HPImageArchive.aspx?format=xml&idx=0&n=1&mkt=en-US"***. That's important, the full URL is contained in this file. Take a look at the label `<image><url></url></image>`, it's the part of the full path, just cat `"www.bing.com"` with it, you will obtain the full path.

​	So, we should download the XML and try to parse it. We require `URLDownloadToFile()` to download remote files:

```c
string xml_url = "https://cn.bing.com/HPImageArchive.aspx?format=xml&idx=0&n=1";
size_t len = xml_url.length();
int nmlen = MultiByteToWideChar(CP_ACP, 0, xml_url.c_str(), len + 1, NULL, 0);
wchar_t* buffer = new wchar_t[nmlen];
MultiByteToWideChar(CP_ACP, 0, xml_url.c_str(), len + 1, buffer, nmlen);
HRESULT hr = URLDownloadToFile(NULL, buffer, _T("C:\\Program Files\\The0d0re C00per\\Bing Backgrouds\\XML\\INDEX.xml"), 0, NULL);
if (hr == S_OK)
{
    cout << "Download XML -----------------> DONE" << endl;
    get_pic_url();
}
else
{
    std::cout << "Xml download failed!Please check whether the network connection is normal!" << std::endl;
    MessageBoxA(NULL, "Xml download failed!Please check whether the network connection is normal!", "WARNING!", MB_OK);
}

```

​	

​	Next, the program should know where `<image><url></url></image>` is and what's in this label. I use `tinyxml` to make it ([more about tinyxml](https://www.google.com/search?client=firefox-b-d&q=tinyxml+parse+xml)).

```c
TiXmlDocument doc;
const char* xmlFile = "C:\\Program Files\\The0d0re C00per\\Bing Backgrouds\\XML\\INDEX.xml";
if (doc.LoadFile(xmlFile))
{
	cout << "Load file -----------------> DONE" << endl;
}
else 
{
    cout << "Can not parse xml!!" << endl;
    MessageBoxA(NULL, "Can not parse xml!! Please restart the program and try again!!", "WARNING!", MB_OK);
}

TiXmlElement* images = doc.RootElement();
TiXmlElement* image = images->FirstChildElement("image");

string WebPicturedomain = "http://www.bing.com";
string WebPictureUrl = "";

if (image != NULL)
    WebPictureUrl = image->FirstChildElement("url")->GetText();

string WebPictureFullpath = WebPicturedomain + WebPictureUrl;
cout << "Today Wallpaper Url Successful analysis!" << std::endl;
cout << "The address is:" << std::endl;
cout << WebPictureFullpath << std::endl;
```

​	

​	`URLDownloadToFile()` again to download the wallpaper...

```c
string pic_url = WebPictureFullpath;
size_t len0 = pic_url.length();
int nmlen0 = MultiByteToWideChar(CP_ACP, 0, pic_url.c_str(), len0 + 1, NULL, 0);
wchar_t* buffer0 = new wchar_t[nmlen0];
MultiByteToWideChar(CP_ACP, 0, pic_url.c_str(), len0 + 1, buffer0, nmlen0);
HRESULT hr0 = URLDownloadToFile(NULL, buffer0, _T("C:\\Program Files\\The0d0re C00per\\Bing Backgrouds\\PIC\\Today Wallpaper.png"), 0, NULL);
if (hr0 == S_OK)
{
    cout << "Wallpaper Successfully Download!!!" << std::endl;
}
else
{
    std::cout << "Wallpaper download failed!Please check whether the network connection is normal!" << std::endl;
    MessageBoxA(NULL, "Wallpaper download failed!Please check whether the network connection is normal!", "WARNING!", MB_OK);
}
```



***Finally, it's time to set wallpaper as the background!!!*** I wrote a function:

```c
int ApplyWallpaper(const char* szFileDir, int displayStyle)
{
    WCHAR wsz[MAX_PATH];
    MultiByteToWideChar(
        CP_ACP,
        0,
        szFileDir,
        -1,
        wsz,
        MAX_PATH
    );
    CoInitialize(NULL);
    std::wstring x = wsz;

    DWORD dwStyle = displayStyle;
    HRESULT hr;
    IActiveDesktop* pIAD;
    hr = CoCreateInstance(CLSID_ActiveDesktop, NULL, CLSCTX_INPROC_SERVER,
        IID_IActiveDesktop, (void**)&pIAD);
    if (!SUCCEEDED(hr))
    {
        int errNum = GetLastError();
        return errNum;
    }
    hr = pIAD->SetWallpaper(x.c_str(), 0);
    if (!SUCCEEDED(hr))
    {
        int errNum = GetLastError();
        return errNum;
    }
    
    WALLPAPEROPT wpo;
    wpo.dwSize = sizeof(wpo);
    wpo.dwStyle = dwStyle;
    hr = pIAD->SetWallpaperOptions(&wpo, 0);
    if (!SUCCEEDED(hr))
    {
        int errNum = GetLastError();
        return errNum;
    }
    
    hr = pIAD->ApplyChanges(AD_APPLY_ALL);
    
    if (!SUCCEEDED(hr))
    {
        int errNum = GetLastError();
        return errNum;
    }
    
    pIAD->Release();

    CoUninitialize();
    
    return TRUE;
}
/*
if (ApplyWallpaper("C:\\Program Files\\The0d0re C00per\\Bing Backgrouds\\PIC\\Today Wallpaper.png", 0))
{
	std::cout << "Wallpaper Set!!" << std::endl;
    MessageBoxA(NULL, "Wallpaper Set!!", "Bing Backgrounds Getter", MB_OK);
}
else
{
	std::cout << "Failed to Set Wallpaper!!" << std::endl;
    MessageBoxA(NULL, "Failed to Set Wallpaper!!", "WARNING!", MB_OK);
}
*/
```

---

## Source code

* You can find the source code or installer on my [Github](https://www.github.com/theodorecooper/).

---

## Linux... 

### 			---------------*Coming soon...*