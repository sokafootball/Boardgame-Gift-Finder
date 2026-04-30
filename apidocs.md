# Introduction

BoardGameGeek provides some of its data in XML form via an API, which users may use according to our XML API terms of use. For details about what data is available via the XML API, see BGG_XML_API and BGG_XML_API2.

Registration and authorization is required for use of the XML API. To register your application, go to https://boardgamegeek.com/applications, and click the button to create an application. Please be patient regarding a response--it may be a week or more before we get back to you.

Registration requirements
You can register either a commercial or non-commercial application. Registration is required for nearly all use of the XML API.

Exceptions: If all you are doing with the XML API is downloading your own collection while logged in, you do not need to register. You can also download other users' collections without registering while logged in, but without a registered application, this will be heavily rate limited. If you routinely need to download multiple users' collections, you should register. You also do not need to register to download the CSV dump of all games while logged in.

Licenses may not be approved in all cases; in particular, any application which, in our judgment, competes with any part of BGG's business, or which harms us in any way, may be denied an application for use of our API. In particular, any application which helps manage ticketing for conventions is likely be be declined. Approved applications which, in our judgement, harm BGG, may have their licenses withdrawn.

Licenses
New Commercial licenses
If your organization is for-profit or if it is used to raise money in any way, or if your application will be showing advertising or offering users any benefit in exchange for payment, it is considered commercial. All commercial applications will require a commercial license.

We currently have the following policies for commercial licenses. These policies are subject to change at any time.

In general, the fee for a commercial license will vary by how the application is monetized.

For applications which are monetized via user payments, for now, we usually offer a free commercial license until you have 100 paying users. Once we have more data on usage, this may change.
For applications which are monetized via advertisements (and not user payments), for now, we usually a free commercial license until you have 1000 users. Once we have more data on usage, this may change.
Commercial applications which are monetized through sales (e.g. online game stores) will usually require a paid commercial license immediately, although we may offer free commercial licenses to local game stores who do not do significant online business.
Applications which are monetized solely through voluntary donations (which do not give the donor any additional features) require a commercial license, but this will most likely be free.
Non-public facing commercial applications are evaluated on a case-by-case basis.
If you wish to obtain a commercial license, first, register your application and choose "Commercial" in the appropriate option.
Costs for commercial licenses, when applicable, are currently determined on a case-by-case basis.

Existing commercial licenses
If you have an existing commercial license, you will still need to register and add the Authorization header, specified below. When you register, please include details about your license, including the cost, if any, whom you discussed this with, and when, and whether it was via email, geekmail, or some other method.

Non-commercial licenses
If your application is purely non-commercial (see definition above) you may be eligible for a non-commercial license. A non-commercial license is generally provided at no cost, but may have different usage limits than a commercial license. Authorization requirements are the same for non-commercial as commercial applications.

Using the XML API for a business
As mentioned elsewhere, the XML API and these policies are subject to change at any time. If you are building a business application that depends on this data, proceed at your own risk.

Using other parts of our API
In addition to our public facing XML API, we have several other private APIs used by our website. Unless otherwise noted or authorized, we are granting no license for use of those endpoints.

In addition to the XML API, this agreement (and Authorization requirements) will also apply to downloading user collections in xml or csv format, with the exception of downloading your own collection directly from the site while logged in, which will be permitted without any registration.

An approved application also will be required for the CSV download of all games, as specified on the BGG_XML_API2 page; if you have an approved application, you will be able to download that CSV directly from the page while logged in, or use the Application Token, as specified below.

Usage limits
We are still determining exact usage limits for the XML API. In general, though, we advice the following:

When possible, all requests should be made by your servers, with the results cached. Having requests for data or resources come directly from clients (either in the browser or an app) may result in too much traffic, which could be grounds for having your license suspended.
You should keep your number of requests to a minimum.
Usage limits may be affected by your license.
You can monitor your current usage by going to https://boardgamegeek.com/applications and clicking "Usage" under your application name.
Application Tokens
Along with registration, we are introducing Authorization tokens, to enforce registration.

Once you have an approved application, you can create Tokens for it by going to https://boardgamegeek.com/applications and clicking "Tokens" by your application. To use a token, you must send your HTTPS request to BGG with an Authorization header, as follows:

Authorization: Bearer e3f8c3ff-9926-4efc-863c-3b92acda4d32

(replacing that token with whatever your token happens to be).
For more details on Authorization headers, see: https://developer.mozilla.org/en-US/docs/Web/HTTP/Authentication
For now, we are using Bearer tokens, but not requiring them to be refreshed; this may change (as may anything else).

If you are unable to add the Authorization header to your requests, you will not be able to use our XML API.

If your token does not seem to be working, please ensure that you are making your requests to the correct domain (boardgamegeek.com, WITHOUT a leading www), and that the format for your authorization header is correct-- "Bearer" followed by a space (no colon!) and the bearer token.

Third party tools for using the API
If you are working on a 3rd party library to allow other applications to use the XML API, you should provide a configuration to allow users of your library to set their application tokens. Each application using your library should have its own token.

Please note that this is for software libraries, in contrast to services. Third party services that allow other applications (not end users) to access our data are strictly prohibited.

If you have an application intended for end users (not programmers), you should obtain your own token, and the application should have access to it; you should not be asking non-programmer end-users to obtain their own token.

Applications which make Client-side requests
If your application must make client side XML API requests from a browser, and you do not want to move your requests server side, the client must have access to the token. This could create a security issue--if your token is captured and used for unauthorized purposes, your access could be revoked, or you may at least have to generate a new token. We encourage you to make your API calls server-side where possible.

Public facing Applications
As mentioned in the XML API terms of use, public facing apps must include the "Powered by BGG" logo, which should link back to BoardGameGeek. Below is an example of the logo, but you can use any of the files found here, as long as you display the logo sized so that the text remains easily legible.

# V1 Docs

Root Path
Use https://boardgamegeek.com/xmlapi/ as the root path for your requests and avoid the www subdomain. Usage of https://www.boardgamegeek.com/xmlapi/ may interfere with request authorization.

Rate Limit
BGG throttles the requests, which is to say that if you send requests too frequently, the server will give you 500 or 503 return codes, reporting that it is too busy. Currently, a 5-second wait between requests seems to suffice.

Commands
Search for games by name and by AKAs
/xmlapi/search

Parameters:
search: String to search for (required)
Syntax: /xmlapi/search?search=<searchString>
Example: https://boardgamegeek.com/xmlapi/search?search=Crossbows%20and%20Catapults
exact: Exact name/aka search only (set it to 1, absent by default) [exact doesn't seem to work yet in BGG 2.0]
Syntax: /xmlapi/search?search=<searchString>&exact=1
Example: https://boardgamegeek.com/xmlapi/search?search=Crossbows%20and%20Catapults&exact=1
Retrieve information about a particular game or games
/xmlapi/boardgame/<gameid>
/xmlapi/boardgame/<gameid>,<gameid2>[...]

Example, single game: https://boardgamegeek.com/xmlapi/boardgame/35424
Example, multiple games: https://boardgamegeek.com/xmlapi/boardgame/35424,2860
NOTE: As of July 2024, the API is limiting multiple game requests to a maximum of 20 game IDs per call see Max 20 items from XML API and XML API 2
Parameters:
comments: Show users' comments on games (set it to 1, absent by default)
Syntax: /xmlapi/boardgame/<gameId>?comments=1
Example: https://boardgamegeek.com/xmlapi/boardgame/35424,2860?comments=1
Optional: page: You can use page to increment the results (set it to the page of results you want, 1 by default)
stats: Include game statistics (set it to 1, absent by default)
Syntax: /xmlapi/boardgame/<gameId>?stats=1
Example: https://boardgamegeek.com/xmlapi/boardgame/2860?stats=1
historical: Include historical game statistics (set it to 1, absent by default) - Use from/end parameters to set starting and ending dates. Returns all data starting from 2006-03-18.
Syntax: /xmlapi/boardgame/<gameId>?historical=1
Example: https://boardgamegeek.com/xmlapi/boardgame/35424,2860?historical=1
from: Set the start date to include historical data (format: YYYY-MM-DD, absent by default )
to: Set the end date to include historical data (format: YYYY-MM-DD, absent by default )
Syntax: /xmlapi/boardgame/<gameId>?historical=1&from=<date>&to=<date>
Example: https://boardgamegeek.com/xmlapi/boardgame/35424,2860?historical=1&from=2009-01-01&to=2009-03-17
Retrieve games in a user's collection
/xmlapi/collection/<username>
Retrieve games in a user's collection. Important definition: A user's collection includes any games the user has added to her collection on BGG. This includes games she owns, games she used to own, games she's rated, games upon which she's commented, games she's played, and games on her wishlist, just to name a few. In this section, references to the collection mean this broader sense of BGG collection, not the user's personal stash of games.

The XMLAPI will place requests for geeklists and user collections into a queue to be processed by backend servers. When this happens, the request will result in an HTTP response of 202 to indicate the request has been queued and is pending processing. These collection requests will result in an HTTP response of 200 along with the XML data once the server has the data available (See Export collections has been updated (XMLAPI developers read this) for details).

Example: https://boardgamegeek.com/xmlapi/collection/eekspider
Filters: (You can use any combination of the below)
own: In (or exclude for 0) a user's collection. That is, the user currently owns it. Collections include games that
Syntax: /xmlapi/collection/<username>?own=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?own=0 - games in zefquaavius' collection that he doesn't own
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?own=1 - games zefquaavius owns
rated
Syntax: /xmlapi/collection/<username>?rated=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?rated=0 - games in zefquaavius' collection that he has not rated
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?rated=1 - games zefquaavius has rated
played
Syntax: /xmlapi/collection/<username>?played=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?played=0 - games in zefquaavius' collection for which he has never logged any plays
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?played=1 - games for which zefquaavius has logged plays
comment: include (or exclude) games with comments
Syntax: /xmlapi/collection/<username>?comment=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?comment=0 - games in zefquaavius' collection upon which he currently has comments
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?comment=1 - games upon which zefquaavius has comments
trade: games listed for trade
Syntax: /xmlapi/collection/<username>?trade=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?trade=0 - games in zefquaavius' collection he is not offering for trade
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?trade=1 - games zefquaavius is offering for trade
want
Syntax: /xmlapi/collection/<username>?want=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?want=0 - games in zefquaavius' collection of which he does not want (i.e. He's not looking to add it his actual collection.)
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?want=1 - games for which zefquaavius wants to acquire
wantintrade
Syntax: /xmlapi/collection/<username>?wantintrade=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wantintrade=0 - games in zefquaavius' collection for which he is not trying to trade anything (i.e. He's not looking to trade for your copy of it.)
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wantintrade=1 - games for which zefquaavius is willing to make a trade
wishlist
Syntax: /xmlapi/collection/<username>?wishlist=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wishlist=0 - games in zefquaavius' collection that are not on his wishlist
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wishlist=1 - games in zefquaavius' wishlist
wanttoplay
Syntax: /xmlapi/collection/<username>?wanttoplay=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wanttoplay=0 - games in zefquaavius' collection which he has no pressing desire to play
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wanttoplay=1 - games zefquaavius currently wants to play
wanttobuy
Syntax: /xmlapi/collection/<username>?wanttobuy=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wanttobuy=0 - games in zefquaavius' collection he doesn't wish to buy
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wanttobuy=1 - games zefquaavius wishes to buy
prevowned
Syntax: /xmlapi/collection/<username>?prevowned=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?prevowned=1 - games zefquaavius previously owned
preordered
Syntax: /xmlapi/collection/<username>?preordered=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?preordered=1 - games zefquaavius has pre-ordered
hasparts
Syntax: /xmlapi/collection/<username>?hasparts=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?hasparts=1 - zefquaavius has spare parts of these games up for offer
wantparts
Syntax: /xmlapi/collection/<username>?wantparts=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wantparts=1 - zefquaavius is looking for spare parts for these games
notifycontent
Syntax: /xmlapi/collection/<username>?notifycontent=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?notifycontent=1 - zefquaavius gets a geekmail whenever these games receive new content on BGG
notifysale
Syntax: /xmlapi/collection/<username>?notifysale=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?notifysale=1 - zefquaavius gets a geekmail whenever a copy of these games are listed in BGGM
notifyauction
Syntax: /xmlapi/collection/<username>?notifyauction=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?notifyauction=1 - zefquaavius gets a geekmail whenever a copy is listed in a geekgold or eBay auction that's listed on BGG
wishlistpriority: (a number from 1 to 5)
Syntax: /xmlapi/collection/<username>?wishlistpriority=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wishlistpriority=4 - games zefquaavius has given a wishlist priority of 4 ("Thinking about it")
minrating: minimum and maximum user rating
Syntax: /xmlapi/collection/<username>?minrating=<1-10>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?minrating=9 - games zefquaavius has given a rating of at least 9
maxrating
Syntax: /xmlapi/collection/<username>?maxrating=<1-10>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?maxrating=2 - games zefquaavius has given a rating of no more than 2 [Note: May be broken in BGG 2.0, or may require other parameters.]
minbggrating: minimum and maximum bgg rating
Syntax: /xmlapi/collection/<username>?minbggrating=<1-10>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?minbggrating=8 - games in zefquaavius' collection with an average BGG rating of at least 8
maxbggrating
Syntax: /xmlapi/collection/<username>?maxbggrating=<1-10>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?maxbggrating=2 - games in zefquaavius' collection with an average BGG rating no more than 2 [Note: May be broken in BGG 2.0, or may require other parameters.]
minplays: minumum and maximum number of recorded plays
Syntax: /xmlapi/collection/<username>?minplays=<number>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?minplays=50 - games zefquaavius has played 50 or more times
maxplays
Syntax: /xmlapi/collection/<username>?maxplays=<number>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?minplays=50&maxplays=99 - games zefquaavius has played more than 49 times, but fewer than 100 times
Other parameters:
showprivate: Show the private fields (purchase price, etc). Default is 1 for logged in users, 0 otherwise, and showprivate=1 only works on your own collection, when you are logged in.
Syntax: /xmlapi/collection/<username>?showprivate=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?showprivate=1 - include private info zefquaavius has listed, provided you're zefquaavius
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?showprivate=0 - If you're zefquaavius, see what everyone else sees when viewing your collection: No private info
Retrieve the messages from a forum/game thread
/xmlapi/thread/<threadid>

Example: https://boardgamegeek.com/xmlapi/thread/381021 [Note: Your browser may interpret this as a request to subscribe to an RSS feed.]
start: Start article (default = 0)
count: Number of articles (default and max = 100)
username: Username to filter for
Retrieve entries from a geeklist
/xmlapi/geeklist/<listid>

Example: https://boardgamegeek.com/xmlapi/geeklist/11205
comments: Retrieve comments? (default absent, set to 1 if you want comments)
Note: the old "start" and "count" parameters are obsolete and no longer supported. They were required in the original api if you wanted to retreive all items on a geeklist longer than 150 items as that's the most that could be returned on a single api call. Currently however the geeklist xml api returns the entire geeklist (all items) in a single call.

# V2 Docs

Introduction
To start, you should read our introductory guide to Using the XML API and our XML API terms of use.

You can access some information from the geek via the BoardGameGeek XML API. Each base URI is described and the various parameters are listed. The parameters and their values are URL-encoded in the standard manner. There are some examples at the end. The resultant output XML is not described here, but XML is "self-describing" right? The output should be quite clear from simple inspection.

For all of the parameters mentioned below, the first parameter you list follows a ? (question mark), and each subsequent parameter follows an & (ampersand).

Related wikis: Data Mining, and BGG XML API2

CSV Downloads
In addition to the XML API, we provide a single CSV file that includes the names, ids, ranks, and average rating for all of the games in the database. If you want all of the game names and ranks in the database, this is the preferred way to get them. You can find the a download link for the CSV here: https://boardgamegeek.com/data_dumps/bg_ranks For licensing purposes, this data is considered to be part of the XML API.

Root Path
Use https://boardgamegeek.com/xmlapi/ as the root path for your requests and avoid the www subdomain. Usage of https://www.boardgamegeek.com/xmlapi/ may interfere with request authorization.

Rate Limit
BGG throttles the requests, which is to say that if you send requests too frequently, the server will give you 500 or 503 return codes, reporting that it is too busy. Currently, a 5-second wait between requests seems to suffice.

Commands
Search for games by name and by AKAs
/xmlapi/search

Parameters:
search: String to search for (required)
Syntax: /xmlapi/search?search=<searchString>
Example: https://boardgamegeek.com/xmlapi/search?search=Crossbows%20and%20Catapults
exact: Exact name/aka search only (set it to 1, absent by default) [exact doesn't seem to work yet in BGG 2.0]
Syntax: /xmlapi/search?search=<searchString>&exact=1
Example: https://boardgamegeek.com/xmlapi/search?search=Crossbows%20and%20Catapults&exact=1
Retrieve information about a particular game or games
/xmlapi/boardgame/<gameid>
/xmlapi/boardgame/<gameid>,<gameid2>[...]

Example, single game: https://boardgamegeek.com/xmlapi/boardgame/35424
Example, multiple games: https://boardgamegeek.com/xmlapi/boardgame/35424,2860
NOTE: As of July 2024, the API is limiting multiple game requests to a maximum of 20 game IDs per call see Max 20 items from XML API and XML API 2
Parameters:
comments: Show users' comments on games (set it to 1, absent by default)
Syntax: /xmlapi/boardgame/<gameId>?comments=1
Example: https://boardgamegeek.com/xmlapi/boardgame/35424,2860?comments=1
Optional: page: You can use page to increment the results (set it to the page of results you want, 1 by default)
stats: Include game statistics (set it to 1, absent by default)
Syntax: /xmlapi/boardgame/<gameId>?stats=1
Example: https://boardgamegeek.com/xmlapi/boardgame/2860?stats=1
historical: Include historical game statistics (set it to 1, absent by default) - Use from/end parameters to set starting and ending dates. Returns all data starting from 2006-03-18.
Syntax: /xmlapi/boardgame/<gameId>?historical=1
Example: https://boardgamegeek.com/xmlapi/boardgame/35424,2860?historical=1
from: Set the start date to include historical data (format: YYYY-MM-DD, absent by default )
to: Set the end date to include historical data (format: YYYY-MM-DD, absent by default )
Syntax: /xmlapi/boardgame/<gameId>?historical=1&from=<date>&to=<date>
Example: https://boardgamegeek.com/xmlapi/boardgame/35424,2860?historical=1&from=2009-01-01&to=2009-03-17
Retrieve games in a user's collection
/xmlapi/collection/<username>
Retrieve games in a user's collection. Important definition: A user's collection includes any games the user has added to her collection on BGG. This includes games she owns, games she used to own, games she's rated, games upon which she's commented, games she's played, and games on her wishlist, just to name a few. In this section, references to the collection mean this broader sense of BGG collection, not the user's personal stash of games.

The XMLAPI will place requests for geeklists and user collections into a queue to be processed by backend servers. When this happens, the request will result in an HTTP response of 202 to indicate the request has been queued and is pending processing. These collection requests will result in an HTTP response of 200 along with the XML data once the server has the data available (See Export collections has been updated (XMLAPI developers read this) for details).

Example: https://boardgamegeek.com/xmlapi/collection/eekspider
Filters: (You can use any combination of the below)
own: In (or exclude for 0) a user's collection. That is, the user currently owns it. Collections include games that
Syntax: /xmlapi/collection/<username>?own=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?own=0 - games in zefquaavius' collection that he doesn't own
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?own=1 - games zefquaavius owns
rated
Syntax: /xmlapi/collection/<username>?rated=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?rated=0 - games in zefquaavius' collection that he has not rated
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?rated=1 - games zefquaavius has rated
played
Syntax: /xmlapi/collection/<username>?played=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?played=0 - games in zefquaavius' collection for which he has never logged any plays
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?played=1 - games for which zefquaavius has logged plays
comment: include (or exclude) games with comments
Syntax: /xmlapi/collection/<username>?comment=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?comment=0 - games in zefquaavius' collection upon which he currently has comments
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?comment=1 - games upon which zefquaavius has comments
trade: games listed for trade
Syntax: /xmlapi/collection/<username>?trade=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?trade=0 - games in zefquaavius' collection he is not offering for trade
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?trade=1 - games zefquaavius is offering for trade
want
Syntax: /xmlapi/collection/<username>?want=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?want=0 - games in zefquaavius' collection of which he does not want (i.e. He's not looking to add it his actual collection.)
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?want=1 - games for which zefquaavius wants to acquire
wantintrade
Syntax: /xmlapi/collection/<username>?wantintrade=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wantintrade=0 - games in zefquaavius' collection for which he is not trying to trade anything (i.e. He's not looking to trade for your copy of it.)
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wantintrade=1 - games for which zefquaavius is willing to make a trade
wishlist
Syntax: /xmlapi/collection/<username>?wishlist=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wishlist=0 - games in zefquaavius' collection that are not on his wishlist
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wishlist=1 - games in zefquaavius' wishlist
wanttoplay
Syntax: /xmlapi/collection/<username>?wanttoplay=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wanttoplay=0 - games in zefquaavius' collection which he has no pressing desire to play
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wanttoplay=1 - games zefquaavius currently wants to play
wanttobuy
Syntax: /xmlapi/collection/<username>?wanttobuy=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wanttobuy=0 - games in zefquaavius' collection he doesn't wish to buy
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wanttobuy=1 - games zefquaavius wishes to buy
prevowned
Syntax: /xmlapi/collection/<username>?prevowned=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?prevowned=1 - games zefquaavius previously owned
preordered
Syntax: /xmlapi/collection/<username>?preordered=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?preordered=1 - games zefquaavius has pre-ordered
hasparts
Syntax: /xmlapi/collection/<username>?hasparts=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?hasparts=1 - zefquaavius has spare parts of these games up for offer
wantparts
Syntax: /xmlapi/collection/<username>?wantparts=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wantparts=1 - zefquaavius is looking for spare parts for these games
notifycontent
Syntax: /xmlapi/collection/<username>?notifycontent=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?notifycontent=1 - zefquaavius gets a geekmail whenever these games receive new content on BGG
notifysale
Syntax: /xmlapi/collection/<username>?notifysale=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?notifysale=1 - zefquaavius gets a geekmail whenever a copy of these games are listed in BGGM
notifyauction
Syntax: /xmlapi/collection/<username>?notifyauction=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?notifyauction=1 - zefquaavius gets a geekmail whenever a copy is listed in a geekgold or eBay auction that's listed on BGG
wishlistpriority: (a number from 1 to 5)
Syntax: /xmlapi/collection/<username>?wishlistpriority=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?wishlistpriority=4 - games zefquaavius has given a wishlist priority of 4 ("Thinking about it")
minrating: minimum and maximum user rating
Syntax: /xmlapi/collection/<username>?minrating=<1-10>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?minrating=9 - games zefquaavius has given a rating of at least 9
maxrating
Syntax: /xmlapi/collection/<username>?maxrating=<1-10>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?maxrating=2 - games zefquaavius has given a rating of no more than 2 [Note: May be broken in BGG 2.0, or may require other parameters.]
minbggrating: minimum and maximum bgg rating
Syntax: /xmlapi/collection/<username>?minbggrating=<1-10>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?minbggrating=8 - games in zefquaavius' collection with an average BGG rating of at least 8
maxbggrating
Syntax: /xmlapi/collection/<username>?maxbggrating=<1-10>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?maxbggrating=2 - games in zefquaavius' collection with an average BGG rating no more than 2 [Note: May be broken in BGG 2.0, or may require other parameters.]
minplays: minumum and maximum number of recorded plays
Syntax: /xmlapi/collection/<username>?minplays=<number>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?minplays=50 - games zefquaavius has played 50 or more times
maxplays
Syntax: /xmlapi/collection/<username>?maxplays=<number>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?minplays=50&maxplays=99 - games zefquaavius has played more than 49 times, but fewer than 100 times
Other parameters:
showprivate: Show the private fields (purchase price, etc). Default is 1 for logged in users, 0 otherwise, and showprivate=1 only works on your own collection, when you are logged in.
Syntax: /xmlapi/collection/<username>?showprivate=<0,1>
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?showprivate=1 - include private info zefquaavius has listed, provided you're zefquaavius
Example: https://boardgamegeek.com/xmlapi/collection/zefquaavius?showprivate=0 - If you're zefquaavius, see what everyone else sees when viewing your collection: No private info
Retrieve the messages from a forum/game thread
/xmlapi/thread/<threadid>

Example: https://boardgamegeek.com/xmlapi/thread/381021 [Note: Your browser may interpret this as a request to subscribe to an RSS feed.]
start: Start article (default = 0)
count: Number of articles (default and max = 100)
username: Username to filter for
Retrieve entries from a geeklist
/xmlapi/geeklist/<listid>

Example: https://boardgamegeek.com/xmlapi/geeklist/11205
comments: Retrieve comments? (default absent, set to 1 if you want comments)
Note: the old "start" and "count" parameters are obsolete and no longer supported. They were required in the original api if you wanted to retreive all items on a geeklist longer than 150 items as that's the most that could be returned on a single api call. Currently however the geeklist xml api returns the entire geeklist (all items) in a single call.
