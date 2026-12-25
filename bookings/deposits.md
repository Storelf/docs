---
description: Ask customers for part of the price when they book online, and what happens to it at checkout and when a booking is cancelled.
---

# Deposits

<Devices />

Ask for part of the price when a customer books online. People who have paid something turn up more often, and at the store they only pay the rest.

## Turn it on

Connect Stripe first: see [Card payments](/settings/card-payments). Each store has its own deposit.

<Where to="booking-settings" />

![The deposit of a store, set to 20 percent of the price](/images/en/deposit-rule.webp)

1. **What to ask for.** No deposit, a share of the price, or a fixed amount.
2. **How much.** A fixed amount is never more than the price of the service.

A service without a price has no deposit. Bookings your team adds in the admin have none either.

## What the customer sees

<Where to="book" />

![The booking page on a phone with the deposit to pay now and what is left to pay at the store](/images/en/deposit-book.webp){.phone}

1. **Now and later.** The deposit, and what is left for the visit.
2. **Pay.** Opens the payment page. Once it is paid, the booking is confirmed: you do not have to approve it.

The time is held for 35 minutes while they pay. If they close the payment page, they can come back to the booking and pay, or choose another time. A booking that is not paid in time disappears, and nobody gets an email about it.

## At checkout

Open the booking and press **Check out**. **Deposit paid online** is already among the payments, and only the rest is left to pay.

## When a booking is cancelled

| Who cancels | The deposit |
| --- | --- |
| The customer, in time | Goes back to their card by itself |
| The customer, too late | They cannot cancel online any more and have to contact you |
| You | You choose. **Return the deposit** is ticked unless you change it |

Until when is “in time”? You set it under **Cancellation policy** in the [booking rules](/bookings/rules). A refund usually takes a few days to show on the customer’s card.

If a customer does not come, the deposit stays with you.

## Where the money is

In your own Stripe account, less the card fee of Stripe and the platform fee of Storelf. A deposit counts in the [sales report](/reports/sales) once you check the booking out.
