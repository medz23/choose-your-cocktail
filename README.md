# Choose Your Cocktail

> It's our New Year beverage menu.

Filter 90 cocktails and 16 shots by colour, strength, taste, and the ingredients you want or don't want. Tap a drink for the amounts and how to make it, or let the page surprise you. The page itself is in Romanian.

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

`strength` and `abv` in `data.js` are estimates worked out from the amounts and the usual alcohol content of each drink. They don't update by themselves, so change them too if you change a recipe.

Photos are from Unsplash; the sources are listed in `img/credits.txt`.
