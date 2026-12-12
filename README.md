# Timetable Maker

A one-page website where a Baby Sensory franchisee picks a theme, types in their class days and times, and downloads a branded timetable image. Nothing is AI generated: every timetable is drawn from the same fixed template (brand green and yellow columns, logo, title, theme pictures), so the same details always give the same picture.

## What franchisees do

1. Open the website.
2. Pick a theme (Spring, Easter, Summer, Summer holiday, Autumn, Baby Pumpkin, Christmas, New Year or Everyday), and change the brand pictures if they like.
3. Check the title, and add a venue if they want one.
4. Add their days, then each class's start time and age group. "Copy to next day" saves retyping.
5. Pick a size (Facebook post, Instagram square, story, or A4 poster) and press **Download timetable**.

Their details stay saved in their own browser, so next term they only change what is different. Nothing is sent anywhere and there are no accounts.

## Extra timetable features

- **Saved details and next term.** Everything is saved in the franchisee's own browser: venues, classes, phone number and booking link (shared with the Messages and Emails pages). When they come back, **Start next term** asks for the first day of term, picks the right theme, clears last term's SOLD OUT and LAST SPACE stickers and keeps everything else. The old version is kept under **Saved copies**, where they can also keep named copies (one per term or area).
- **All sizes.** **Download all sizes** makes one zip file with the A4 print version, Instagram post (1080 × 1350), story (1080 × 1920, kept clear of Instagram's buttons), Facebook cover (1640 × 624, kept away from the edges that phones trim) and Facebook post. Sizes are the `SIZES` list at the top of `render.js`; `ALL_SIZES` says which go in the zip.
- **QR code.** Under **Your details**, tick "Add a QR code" and it appears in the top corner, linking to their booking page. It's made in the browser by `vendor/qrcode.js` (qrcode-generator by Kazuhiko Arase, MIT licence).
- **Several venues.** **+ Add another venue** adds a row; each day then has a Venue drop-down and shows its venue under the day name. Add the same day twice for two venues on one day. Up to 8 days fit.
- **Term dates.** Pick the first day of term and the number of weeks; it lists every session date for each day and skips half term. Half term is a best guess (mid February, the late May bank holiday week, or the last week of October), so franchisees should check it against their council's dates. The dates can be copied, or shown under the title. The date logic is in `season.js`.
- **Seasonal theme.** On a first visit the theme matches the time of year, and afterwards a note suggests the theme that fits the term start date (Christmas in December, New Year in early January, Easter from three weeks before Easter Sunday, Baby Pumpkin in late October, and so on). The rules are `suggestTheme` in `season.js`.
- **Brand checks.** A box above the download buttons lists anything to fix: a long or all-capitals title, text shrunk too small to read, a title on brand yellow or green (measured from the picture, so it also catches background photos), an uploaded logo, classes that finish before they start, and a QR code with no booking link. The first download with a warning asks them to check it, with a **Download anyway** button. The checks are in `guard.js`.
- **Share link.** **Copy share link** packs the whole timetable into the link itself (after the `#`), so head office can check it or a colleague can copy it. Nothing is uploaded. Uploaded logos and photos aren't included. If the person opening it already has a timetable, theirs is kept as a saved copy first.
- **Campaign pack.** **Campaign pack** downloads one zip file with the timetable in every size, the gift voucher (from the Gift vouchers page) and the email (from the Emails page, as `email.html` plus the words in a text file). The voucher and email only get added when the site is opened from the web, not from a file on the computer. The code is in `pack.js` and `zip.js`.

## Gallery

`gallery.html` (the **Gallery** tab) shows finished examples, each with a link that opens the maker with the same theme. To add one, save the picture in `examples/` and add a line to the `GALLERY` list at the top of `gallery.js`. Only add a franchisee's name (`by:`) with their permission.

## Message templates

`messages.html` (the **Messages** tab) gives franchisees ready-worded messages for parents: welcome, class reminder, class cancelled, spaces available, a space from the waiting list, rebooking, we missed you, and an end of term thank you. Each one is filled in from the classes and venue on the timetable page plus the franchisee's own name, area, phone and booking link. **Send in WhatsApp** opens WhatsApp (or WhatsApp Business) with the message typed out; nothing is sent until they press send. The wording is in the `TEMPLATES` list in `messages.js`.

## Emails

`email.html` (the **Emails** tab) builds a branded email that franchisees copy and paste into Outlook or Gmail. They pick a starting point (newsletter, spaces available, new term booking, welcome, special event, end of term thank you, or blank), a colour set (green, yellow or soft) and up to three brand pictures, then edit the subject, preview text, heading and message. It can show their classes from the Timetable page (with LAST SPACE and SOLD OUT marked), a "Book" button and their contact details. **Copy email** copies it ready to paste into a new email; **Copy HTML code** and **Download .html** are for mailing tools like Mailchimp. The email is built the way email programs need: tables, inline styles, Arial as the fallback font, and the logo and pictures linked from the live site (`assets/`), so those files must stay online. The wording and layout are in `email.js`.

## Gift vouchers

`voucher.html` (the **Gift vouchers** tab) makes a branded gift voucher from a fixed template based on the Darlington voucher: an amount (for example £50) or something else (for example one term of classes), optional To and From names, a voucher number that goes up by one after each download or print, an optional expiry date, who to contact to redeem it, and editable terms. It downloads as a picture or prints on A4 landscape. The drawing is in `voucher.js`.

## Party posters

`party.html` (the **Party posters** tab) makes an A4 party poster from a fixed template based on the Darlington parties poster: up to four packages with prices and what's included, the main heading, availability, booking contact, an optional photo in the circle (otherwise a brand picture), the "Now taking bookings" circle and the award badge. The drawing is in `party.js`.

## Putting it online for free (GitHub Pages)

1. Sign in at github.com (a free account is fine) and create a new **public** repository, for example `timetable-maker`.
2. Choose **uploading an existing file** and drag in everything in this folder, including the `fonts`, `assets` and `vendor` folders. The `tools` folder and this README are optional; keep `examples` if you want the Gallery page.
3. Open the repository's **Settings → Pages**, set Source to **Deploy from a branch**, choose `main` and `/ (root)`, and save.
4. After a minute the site is live at `https://<your-username>.github.io/timetable-maker/`. Share that link with franchisees.

To change something later, upload the changed file to the same repository and the site updates itself.

Netlify Drop (app.netlify.com/drop) or Cloudflare Pages also work on their free plans: drag this folder in and they give you a link.

## Trying it on your own computer

Double-click `index.html`. It works offline because the fonts are included.

## Changing the look

- **Themes** are in `themes.js`. Each theme has a name, default title, title colour, a background and two corner decorations. Copy one and edit it to add a new theme.
- **Brand colours** are at the top of `themes.js`, taken from the Baby Sensory brand book: green `#75C044`, yellow `#FFEB00`, yellow tint `#FFFCD5`, green tint `#E8F1D9` and black tint `#58595B`. Text follows the brand book's pairings: yellow or white on green, green on yellow.
- **Age groups** in the drop-down are the `AGES` list at the top of `app.js`.
- **Sizes** are the `SIZES` list at the top of `render.js`.
- **Fonts** follow the brand book: Delius for the day names (sub-headers), and Nunito in place of Museo Sans Rounded for the title and times. Museo Sans Rounded is a paid font; if you have a web licence for it, add the file to `fonts/` and swap it in at the top of `render.js`.
- **Logo and brand pictures** live in `assets/` (`assets/logo.png` and `assets/elements/`). Each theme picks default pictures for beside the logo (`cornerPics`) and the bottom of the columns (`footPics`) in `themes.js`, and franchisees can change them under "Pictures". To add a picture, save it as a PNG in `assets/elements/`, add it to the `ELEMENTS` list in `themes.js`, then run `python3 tools/build_assets.py`. That script packs the images into `assets-data.js`, which lets the page work even when opened straight from a folder.
