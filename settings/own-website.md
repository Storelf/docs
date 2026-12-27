---
description: Show your services, prices, opening hours, locations and booking buttons on a website you already have.
---

# Your own website

<Devices />

Already have a website? Keep it. A few lines show your services, prices, opening hours, locations and gift cards there, with buttons that open booking. Change a price in Storelf and your website follows.

No website yet, or time for a new one? [Start with a finished one](#start-with-a-finished-website).

## Before you start

- Your storefront must be open to everyone. Your website can then show what your storefront already shows.
- You, or the person who looks after your website, must be able to add HTML to it. In most website builders the block is called **Custom HTML**, **Embed** or **Code**.
- Have the [web address](/settings/web-address) of your store ready. Use the one from us, such as `my-store.stores.au`.

## Add it

1. Paste this at the end of the page, and put in your own address:

   ```html
   <script src="https://cdn.jsdelivr.net/gh/Storelf/storelf-js@1/dist/storelf.min.js" data-store="my-store.stores.au" defer></script>
   ```

2. Put one of these where it should appear:

| To show | Write |
| --- | --- |
| A button that opens booking | `<storelf-book>Book now</storelf-book>` |
| All services with prices | `<storelf-price-list></storelf-price-list>` |
| One category | `<storelf-price-list category="Massage"></storelf-price-list>` |
| Opening hours | `<storelf-hours></storelf-hours>` |
| Every location, with address, phone and directions | `<storelf-locations></storelf-locations>` |
| A Google map with a pin at your address | `<storelf-map></storelf-map>` |
| Gift cards you sell online | `<storelf-gift-cards></storelf-gift-cards>` |

They take the font and colours of your page, and the language of the page if Storelf has it.

**Example.** A page with a booking button and a price list:

```html
<h2>Our services</h2>
<storelf-price-list>Call us for our prices: (02) 5550 1234</storelf-price-list>
<storelf-book>Book a visit</storelf-book>

<script src="https://cdn.jsdelivr.net/gh/Storelf/storelf-js@1/dist/storelf.min.js" data-store="my-store.stores.au" defer></script>
```

The words inside a part show until your store answers, or if it cannot be reached.

## Start with a finished website

[storelf-starter](https://github.com/Storelf/storelf-starter) is a one-page website, free to copy. It already shows your services with prices, About text, gift cards, map and opening hours, and whether you are open now. The shop in the pictures is made up.

![A finished one-page website with a picture, a booking button and the price list](/images/en/website-starter.webp)

![The same website on a phone: top, services and map](/images/en/website-starter-phone.webp)

1. Open [storelf-starter](https://github.com/Storelf/storelf-starter) and press **Deploy with Vercel**. You get your own copy and it is published at once. You need an account at GitHub and at Vercel.
2. In the file `index.html`, change `demo-store.json` to the web address of your store, such as `my-store.stores.au`.
3. In the same file, write your name, the title and one sentence about your business.
4. Put your own photos in `images`, and change the colours at the top of `style.css`.

Not used to files like these? Send the link to the person who makes your website. It is a small job for them.

## A button for one service

Open your booking page and choose the service. The number at the end of the address, such as `…/book?service=12`, is the one to use:

```html
<storelf-book service="12">Book a massage</storelf-book>
```

## Keep your own design

You can keep your page exactly as it is and only let the words follow Storelf, for example the prices in your own table. Your web designer finds how in the guide for developers.

## For developers

Both are open source and free to use:

- [storelf-js](https://github.com/Storelf/storelf-js) is the script on this page. Its guide has every part, [your own design](https://github.com/Storelf/storelf-js#your-own-design), and how to use it in JavaScript or while building a static site.
- [storelf-starter](https://github.com/Storelf/storelf-starter) is the finished website built on it: ordinary HTML and CSS, nothing to install.

## Good to know

- **Customers book and pay on your storefront.** The buttons open it, with the service already chosen. That keeps their details and cards safe.
- **Only public information is shown.** No customers, no staff and no bookings.
- **A price that starts at an amount.** Tick **This is a starting price** in the [service](/team/services), and it shows as “From $125”.

## If nothing shows

- Check the address in `data-store`: no `https://`, no spaces.
- Open your store’s address in a private window. If it asks for a password, your storefront is not open to everyone yet.
- Some website builders remove scripts from normal text blocks. Use their block for custom HTML.
