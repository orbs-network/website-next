# Form configuration

Both forms use server-side Resend credentials. Configure these variables in
Vercel for each environment that should accept real submissions:

- `RESEND_API_KEY`: a key permitted to send emails and manage contacts.
- `CONTACT_FROM_EMAIL`: a sender on a verified Resend domain.
- `CONTACT_TO_EMAIL`: optional enquiry inbox; defaults to `hello@orbs.com`.
- `RESEND_SEGMENT_ID`: the newsletter segment that receives confirmed subscribers.
- `NEWSLETTER_FROM_EMAIL`: sender of the newsletter confirmation email, on a verified Resend domain.
- `SUBSCRIBE_TOKEN_SECRET`: at least 32 characters (`openssl rand -base64 32`); signs the confirmation links.

The newsletter uses the current Contacts API with `segments: [{ id }]`.
`RESEND_AUDIENCE_ID` is no longer used. See Resend's
[migration guide](https://resend.com/docs/dashboard/contacts/migrating-from-audiences-to-segments).

The contact form forwards enquiries to the team with the submitter as Reply-To.
It sends no autoresponder. Newsletter signup is double opt-in: the form's POST
emails the address a signed link that expires after 48 hours, and only
`/api/subscribe/confirm/` adds the contact to the configured segment.

After changing Vercel configuration, deploy again. Before closing #266, submit
an agreed test enquiry and newsletter signup through the deployed forms. Confirm
the enquiry reaches `hello@orbs.com`, the confirmation email arrives, and after
its link is clicked the signup appears in the configured segment. An API success response alone does not establish inbox delivery.
