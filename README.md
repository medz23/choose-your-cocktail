# Choose Your Cocktail

> It's our New Year beverage menu.

Filter 112 cocktails, 21 shots and 18 plain drinks (sparkling wine, beer, mulled wine, soft drinks) by type, hot or cold, colour, strength, taste, and the ingredients you want or don't want. Tap a drink for the amounts and how to make it, or let the page surprise you. The page itself is in Romanian.

Tap the heart to keep favourites, and "Am băut asta" to add a drink, with the time, to your own list of what you had each evening; a random GIF or picture pops up every time. Both the favourites and the list stay in the visitor's browser (`localStorage`): nothing is sent anywhere, and everyone sees only their own.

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
| Photos | `img/`, named by drink number (`07.jpg`), 640 × 594 px |
| Colours of the page | the first lines of `style.css` |
| Filter names and the drawn glasses | the top of `app.js` |
| Time zone of the list | `TIME_ZONE`, at the top of `app.js` |
| GIFs and pictures after "Am băut asta" | put the file in `gif/` and its name in `GIFS`, at the end of `data.js` |

`strength` and `abv` in `data.js` are estimates worked out from the amounts and the usual alcohol content of each drink. They don't update by themselves, so change them too if you change a recipe.

Photos are from Unsplash; the sources are listed in `img/credits.txt`.
