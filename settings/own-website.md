---
description: Show your services, prices, opening hours, locations and booking buttons on a website you already have.
---

# Your own website

<Devices />

Already have a website? Keep it. A few lines show your services, prices, opening hours, locations and gift cards there, with buttons that open booking. Change a price in Storelf and your website follows.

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

## A button for one service

Open your booking page and choose the service. The number at the end of the address, such as `…/book?service=12`, is the one to use:

```html
<storelf-book service="12">Book a massage</storelf-book>
```

## Keep your own design

You can keep your page exactly as it is and only let the words follow Storelf, for example the prices in your own table. Your web designer finds how in the [guide for developers](https://github.com/Storelf/storelf-js#your-own-design). It is open source and free to use.

## Good to know

- **Customers book and pay on your storefront.** The buttons open it, with the service already chosen. That keeps their details and cards safe.
- **Only public information is shown.** No customers, no staff and no bookings.
- **A price that starts at an amount.** Tick **This is a starting price** in the [service](/team/services), and it shows as “From $125”.

## If nothing shows

- Check the address in `data-store`: no `https://`, no spaces.
- Open your store’s address in a private window. If it asks for a password, your storefront is not open to everyone yet.
- Some website builders remove scripts from normal text blocks. Use their block for custom HTML.
