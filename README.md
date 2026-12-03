# E-commerce Marketplace API

NestJS backend for a multi-vendor marketplace: customers, sellers and admins, catalog, cart, coupons, orders, Stripe payments, reviews, real-time notifications and an admin dashboard.

## Stack

NestJS 11, MongoDB (Mongoose), Redis (ioredis), JWT access/refresh tokens, Stripe, Cloudinary, Gmail SMTP, GraphQL (Apollo), Socket.IO.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` and fill in the values. `ENCRYPTION_KEY` must be 64 hex characters, generate secrets with `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`.
3. Start Redis, for example `docker run -d --name redis -p 6379:6379 redis`.
4. Forward Stripe events and copy the printed signing secret into `STRIPE_WEBHOOK_SECRET`:
   `stripe listen --forward-to localhost:5000/api/webhooks/stripe --events "checkout.session.completed,payment_intent.succeeded,payment_intent.payment_failed,charge.refunded"`
5. `npm run start:dev`

Signup only creates customers and sellers. Promote the first admin by changing `role` to `admin` on its document in the `users` collection.

## Conventions

- Every route lives under `/api`. Successful responses are `{ success: true, data }`, errors are `{ success: false, statusCode, message, path, timestamp }`.
- Protected routes expect `Authorization: Bearer <accessToken>`.
- Uploads use `multipart/form-data` (images only, 5 MB each).

## REST API

| Area | Routes |
| --- | --- |
| Auth | `POST /auth/signup`, `confirm-email`, `resend-confirmation`, `login`, `refresh-token`, `logout`, `forgot-password`, `reset-password` |
| Users | `GET/PATCH /users/profile`, `PATCH /users/profile-image`, `PATCH /users/change-password`; admin: `GET /users`, `GET/DELETE /users/:id`, `PATCH /users/:id/role` |
| Brands, categories | `GET /brands`, `GET /categories` (public); admin: `POST`, `PATCH /:id`, `DELETE /:id` |
| Products | `GET /products` (search, category, brand, seller, price, rating, stock, sort, pagination), `GET /products/:id`, `GET /products/:id/related`; seller/admin: `POST`, `PATCH /:id`, `DELETE /:id` |
| Reviews | `GET/POST /products/:productId/reviews`, `PATCH/DELETE /reviews/:id`; admin: `GET /reviews` |
| Cart | `GET /cart`, `POST /cart/items`, `PATCH/DELETE /cart/items/:itemId`, `DELETE /cart`, `POST/DELETE /cart/coupon` |
| Wishlist | `GET /wishlist`, `POST/DELETE /wishlist/:productId` |
| Coupons | admin: `POST/GET /coupons`, `GET/PATCH/DELETE /coupons/:id` |
| Orders | `POST /orders`, `GET /orders`, `GET /orders/:id`, `POST /orders/:id/cancel`; seller: `GET /orders/seller`; admin: `GET /orders/all`, `PATCH /orders/:id/status` |
| Payments | `POST /orders/:id/checkout`, `POST /orders/:id/payment-intent`, `POST /orders/:id/confirm-payment` (test mode only), `POST /webhooks/stripe` |
| Dashboard | admin: `GET /admin/dashboard/overview`, `sales`, `top-products`, `low-stock` |

Orders are created from the cart with a fixed price snapshot, stock is reserved atomically and the coupon is consumed. Card orders become `confirmed` when Stripe reports the payment, cash orders are marked paid on delivery. Unpaid card orders are cancelled after `ORDER_PAYMENT_WINDOW_MINUTES` and their stock is released. Cancelling a paid order refunds it.

## GraphQL

`POST /api/graphql` (Apollo Sandbox when opened in a browser). Queries: `products`, `product`, `relatedProducts`, `categories`, `category`, `brands`, `brand`. Authenticated: `me`, `myCart`, `addToCart`. Admin: `users`.

## Real time

Connect with Socket.IO to the `/notifications` namespace and pass the access token as `auth: { token }`.

| Event | Sent to |
| --- | --- |
| `order:created`, `order:status`, `order:paid`, `order:cancelled` | the buyer, the sellers in the order, admins, and clients tracking the order |
| `review:created` | the seller of the reviewed product |

Clients can emit `orders:track` and `orders:untrack` with `{ orderId }` to follow a single order. Logging out disconnects the session's sockets.

## Security notes

Passwords are hashed with bcrypt, phone numbers are encrypted at rest, OTP codes and failed logins are rate limited through Redis, sessions can be revoked, and webhook events are signature checked and de-duplicated.
