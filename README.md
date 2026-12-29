# Choose Your Cocktail

> It's our New Year beverage menu.

Filter 147 cocktails, 27 shots and 20 plain drinks (sparkling wine, beer, mulled wine, soft drinks) by type, hot or cold, colour, strength, taste, and the ingredients you want or don't want. Tap a drink for the amounts and how to make it, or let the page surprise you. The search bar looks through names, ingredients, colours and tastes, without caring about diacritics or a wrong letter. The page itself is in Romanian.

Tap the heart to keep favourites, and "Am băut asta" to add a drink, with the time, to your own list of what you had each evening, with a counter for each drink; a random GIF or picture pops up every time. From the hearts and from the thumbs down the menu learns what each person likes: "if you liked X and Y, try these" goes first, and what resembles the drinks they didn't like goes last. All of it stays in the visitor's browser (`localStorage`): nothing is sent anywhere, and everyone sees only their own.

`games.html` has a few drinking games for the same evening. On one phone: a wheel with everybody's names, air hockey and ping-pong for two, slots, a deathroll, a race, a bomb, falling drinks to catch on a tray, a random drink from the menu to catch in a shaker, a full glass to pass around without spilling and others; in a one-on-one challenge the loser gets a shot, then both have a ten-minute break. A score, in the same browser, counts what everybody had to drink, and the GIFs show up here too. Some games can also be played without names, everybody on their own phone. Every dozen rounds it asks for a glass of water. What a person has on minus in the menu, or did not like, never comes up in the games.

Plain HTML, CSS and JavaScript: no build step and no dependencies. To try it on your computer, open `index.html` in a browser.

## Put it online with GitHub Pages

1. Upload these files to a public repository. `index.html` has to be at the top level, not inside a folder.
2. In the repository, open **Settings → Pages**.
3. Under **Source** choose **Deploy from a branch**, then pick `main` and `/ (root)`, and save.
4. The site goes live at `https://USERNAME.github.io/choose-your-cocktail/`, or whatever you named the repository.

## Change it

| What | Where |
| --- | --- |
| Drinks, amounts, instructions | `data.js`, one drink per line; the fields are explained at the top |
| Photos | `img/`, named by drink number (`07.jpg`), 640 × 594 px. A drink without one gets a drawn glass |
| Colours of the page | the first lines of `style.css` |
| Filter names | the top of `app.js` |
| The drawn glasses and their colours | `glass.js` |
| What the games say | the top of `games.js` |
| How it guesses what somebody likes | `taste.js` |
| Time zone of the list | `TIME_ZONE`, at the top of `app.js` |
| GIFs and pictures | put the file in `gif/` and its name in `GIFS`, at the end of `data.js` |

`strength` and `abv` in `data.js` are estimates worked out from the amounts and the usual alcohol content of each drink. They don't update by themselves, so change them too if you change a recipe.

Photos are from Unsplash; the sources are listed in `img/credits.txt`.
