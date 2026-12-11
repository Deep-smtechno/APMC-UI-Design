Figma AI Prompt — APMC Market Yard Management System

Design a complete modern APMC (Agricultural Produce Market Committee) Market Yard Management System UI/UX mockup for web panel + trader mobile app, focused on high-speed vegetable market operations, weighbridge entry, trader billing, APMC fee collection, stock reconciliation, analytics, and accounting.

This is a real mandi / shakbhaji market workflow product, so do not design it like a generic ERP. It should feel like a practical, fast, field-usable, government-grade but modern software system.

The system should support the full operational journey from truck/farmer/trader arrival at gate, to weighbridge slip generation, to trader sale billing, to APMC office analytics, reconciliation, and fee collection.

1. Product Context

This product is for an APMC vegetable market yard where:

Farmer / seller / truck arrives at gate
Gate operator creates entry / gate pass
Vehicle goes through weighbridge
Slip and receipt are generated
Stock is assigned / tagged against trader / stall holder
Trader sells vegetable stock to buyers very quickly in the morning rush
Trader creates fast sale bills
APMC office monitors:
which trader received how much stock
how much was sold
daily rate sheet
1% APMC market fee
trader commission
stock matching / reconciliation
trader payment ledger / outstanding

The system must support Gujarati, Hindi, and English language switching.

2. Users / Roles

Design the system for these roles:

A. Gate User / Gate Operator
Registers incoming trucks / farmers / vehicles
Handles weighbridge entry
Creates gate pass and slips
Assigns trader / stall holder
Captures entry time and stock details
B. Trader / Agent
Receives stock
Sells to multiple buyers very quickly
Creates sale entries / bills
Manages daily transactions
Sees stock inward vs sold balance
Tracks commission, APMC fee, buyer dues, payments
Supports multiple users under one trader
owner
billing staff
helper / operator
C. APMC Officer / Office User
Monitors all traders
Sees gate inward stock data
Sees trader-wise sales
Checks stock reconciliation
Collects 1% APMC fees every 15 days
Maintains daily charge sheet / min-max rates
Reviews reports, analytics, pending payments, and overall market operations
D. APMC Admin / Super Admin
User management
Trader master
Commodity master
Stall / shop master
Vehicle master
Reports, settings, fee rules, permissions
3. Platforms to Design
A. Web Panel

For:

APMC office
Gate users
Admin
Desktop-first responsive web application
B. Trader Mobile App

For:

Traders and their staff
Fast billing during heavy morning rush
Mobile-first Android-style app design
Very large touch targets
Very fast entry flow
Very few steps
Minimal typing
Easy number input
4. Design Style / UI Direction

Create a premium, clean, modern, and professional UI, but practical for mandi operations.

Visual style:
Government-grade but modern
Clean white / light background
Soft green, saffron-orange, blue, and neutral gray accents
Minimal clutter
Strong use of data cards, tables, filters, and status chips
Very user-friendly for semi-technical users
High readability
Strong Gujarati font support
Clean dashboard look
Subtle icons
Simple but polished forms
Fast operational design, not decorative
UX principles:
Design for speed
Design for real market rush
Avoid unnecessary scrolling
Avoid long dropdown searches
Use:
quick tiles
smart suggestions
recent items
favorite items
grid-based selection
search-first UI
barcode / QR possibilities
big numeric keypad inputs
one-tap repeat actions
5. Important Commodity / Item Handling Requirement

The shakbhaji / commodity list changes frequently, so do not make a small fixed static list only.

Use a dynamic Commodity Master that supports frequent update by admin.
The attached Gujarati shakbhaji list should be treated as a sample commodity master.

Examples include:

Batata
Kanda
Lasan
Tameta
Ringan
Cabbage / Kobi
Marcha
Dungri
Bhinda
Dudhi
Karela
Papdi
Gavar
Suran
Turia
etc.
Very important:

For trader billing, do not force the trader to scroll through a long list to find an item.
Design a fast item selection system such as:

top frequent items
recent items
favorite items
trader-specific frequent items
Gujarati quick tiles
type-to-search with instant result
phonetic search
voice search option
category-based quick grid
“Add new temporary item” option if needed

This is critical because traders may handle 10 to 15 buyers per minute in busy market hours.

6. Main Workflow to Design
MODULE 1 — LOGIN, ROLE SELECTION, LANGUAGE

Design:

Login screen
Role-aware login
Language selector: Gujarati / Hindi / English
Forgot password / OTP / PIN
Fast trader login
Sub-user login under trader
Welcome screen / role dashboard routing
MODULE 2 — GATE ENTRY + WEIGHBRIDGE FLOW

This is the first main workflow.

When truck / farmer / trader arrives, the gate operator creates entry.

Gate entry form should capture:
Arrival type: Farmer / Seller / Trader / Truck
Seller / farmer name
Address
Mobile number
Vehicle type
Vehicle number
Commodity name
Number of bags / packages / units
Approx quantity
Assigned trader / stall holder
Entry date
Entry time
Notes
Gate user name
Gujarati labels to reflect real-world field usage:

Include the following slip-oriented fields in Gujarati style:

આવેલ જણસી વેચનારનું નામ તથા સરનામું
આવેલ જણસીનું નામ અને દાગીનાની / બેગોની સંખ્યા
commodity options such as:
બટાટા
કાંદા
લસણ
ટામેટા
અન્ય

Also include:

આવેલ જણસી કયા વાહનમાં લાવ્યા તેની વિગત તથા વાહન નંબર
દાખલ થવાનો સમય
કયા સ્ટોલ ધારક મારફત વેચાણ કરવાના છો તેનું નામ

The gatekeeper will write the trader / stall holder name, so the system can track how much stock came for which trader.

Gate Output / Slip Design

Design the UI so one entry creates three linked receipt/slip records:

Slip 1 — Arrival / Produce Slip

For arrival and trader reference:

Seller name and address
Commodity name
Bag / package count
Trader / stall holder name
Entry time
Gate number
Slip number
Slip 2 — Weighbridge Receipt for Driver

This is the driver receipt.

Include:

Entry charge = ₹50
જમા આપનારનું નામ અને સરનામું
Truck number
Gross weight
Tare weight
Net weight
In time
Out time
Weighbridge slip number
Printed receipt style
Slip 3 — Gate / APMC / Trader Copy

A structured record copy visible to:

Trader
APMC office user
Gate user

These three copies should be represented in the system as:

print view
digital record
status of who received it
Gate User Screens

Design:

Gate dashboard
New gate pass entry
Weighbridge capture screen
Slip preview screen
Print / reprint screen
Entry register view
Live vehicle-in-yard status
Trader-wise inward stock view
Commodity-wise inward summary
MODULE 3 — TRADER MOBILE APP (HIGH-SPEED SALE ENTRY)

This is the most important part.
The trader is very busy in the morning and handles many buyers quickly.
Currently traders write in notebooks because writing is faster.
So the app must be designed so that digital entry becomes even faster than notebook writing.

UX goal:
ultra-fast billing
minimal steps
one-hand use
quick repeat actions
auto-save
offline-friendly feel
no heavy screens
no slow loading
item selection in 1–2 taps
very simple numeric input flow
Trader App Core Screens
1. Trader Home Dashboard

Show:

Today inward stock
Today sold stock
Remaining stock
Today sale value
APMC fee
Commission earned
Buyer count
Pending payments
Quick action buttons:
New Sale
Inward Stock
Buyer Ledger
Today Summary
Payments
Reports
2. Quick Sale Entry Screen

Must be extremely fast.

Design a mobile screen where trader can:

select buyer or enter quick buyer name
select commodity using fast UI
enter multiple line items
each line item includes:
commodity name
quantity / weight (kg)
rate per kg
total
allow same commodity to have different rate groups, for example:
10 kg @ ₹100
20 kg @ ₹300
15 kg @ ₹180
auto-calculate line totals
auto-calculate gross bill total
Important:

The same inward stock may be sold in multiple small quantities at different rates.
Show a lot-based or split-rate entry interface.

3. Fees / Charges in Trader Bill

Support:

Hamal charge = ₹3 (worker fee)
Trolley charge = ₹5
1% APMC market fee on total stock sale value
5% trader / agent commission on item total bill value

Example:
If bill amount = ₹33,360

APMC market fee = ₹333.60
Trader commission 5% = ₹1,668
Billing behavior:
Trolley charge may be tracked separately and may not always appear in the customer bill
System should support:
visible charges
hidden/internal charges
item-wise or bill-wise charges

Design settings for:

show / hide charge on print bill
include / exclude in customer bill
internal accounting only
4. Bill Preview Screen

Show:

buyer details
trader details
commodity rows
quantity, rate, total
subtotal
hamal
trolley
APMC fee
commission
final amount
paid / unpaid
payment mode
print / WhatsApp / share
5. Buyer Ledger / Khata Screen

Show:

buyer-wise transactions
outstanding
received payments
due amount
last purchase
bill list
payment history
6. Inward vs Sold Stock Screen

Trader should see:

commodity received from gate pass
total sold
current balance
mismatch if any
unsold quantity
7. Multi-user under One Trader

Design a screen where one trader can have:

owner
manager
billing operator
helper

Show:

permissions
activity logs
which staff created which bill
MODULE 4 — APMC OFFICER WEB PANEL

The APMC office must be able to see overall market control.

Office Dashboard should show:
Total inward vehicles today
Total trader-wise inward stock
Total commodity-wise inward stock
Total sale value today
Total APMC fee generated
Total fee collected
Outstanding fee
Total traders active today
Top commodities today
Top traders by sale value
Mismatch stock alerts
Pending reconciliation alerts

Use:

KPI cards
charts
trader tables
commodity trend charts
payment due charts
Trader-wise Monitoring

When APMC officer opens a trader, show:

Trader Profile Overview
Trader name
Stall number
mobile
licence details
fee cycle
collection status
users under trader
Trader Performance
inward stock by commodity
sold stock by commodity
balance stock
total bill amount
total 1% market fee
commission trends
payment received
outstanding dues
bill count
buyer count
Stock Matching / Reconciliation Analytics

This is a very important module.

Use data from gate pass and sale bills to compare:

how much stock came in
which commodity
for which trader
how much trader sold
balance / pending / mismatch

Show:

commodity-wise inward quantity
commodity-wise sold quantity
remaining quantity
mismatch quantity
shortage / excess alert
date filters
trader filter
commodity filter

Create:

reconciliation dashboard
detailed comparison table
color alerts
“needs review” flags

This module should clearly tell the APMC officer whether received stock and billed sold stock are matching or not.

MODULE 5 — DAILY CHARGE SHEET / RATE SHEET

APMC office should have a screen to enter the daily minimum and maximum selling rates of each vegetable / commodity.

Design a module called:

Daily Charge Sheet / Daily Market Rate Entry

Fields:

date
commodity
min rate
max rate
modal rate (optional)
remarks
entered by

Show:

daily rate table
quick edit
bulk update
trader view reference
printable daily rate sheet

This should help the office compare actual selling behavior with daily market range.

MODULE 6 — APMC FEE COLLECTION (1% COLLECTION CYCLE)

APMC charges 1% fee based on trader sales.

The trader comes to pay this amount every 15 days:

1st to 15th period
16th to 30th / month-end period

Design a fortnight collection system.

Office Collection Module

Show:

billing period filter
trader list
sales total
1% APMC fee due
already paid
pending
due date
collection status
Collection entry screen

Fields:

trader
period
amount due
amount received
payment date
payment mode
receipt number
remarks
Outputs:
fee receipt
ledger
pending list
overdue trader report
MODULE 7 — ACCOUNTING / LEDGER / PAYMENTS

Both trader and office side should have accounting visibility.

Trader Accounting
buyer receivables
cash received
bank received
pending amounts
daily summary
expenses / charges
commission earned
APMC fee payable
APMC Office Accounting
trader-wise fee receivable
trader-wise fee collected
outstanding
collection register
daily cash/bank report
fee summary

Design:

ledgers
payment forms
receipt views
settlement summary
export / print views
MODULE 8 — MASTERS

Design master data screens for:

Commodity Master
dynamic commodity list
Gujarati / Hindi / English names
category
status
popular/favorite flag
trader-specific favorites
Trader Master
trader name
shop / stall number
licence number
address
contact
owner name
active users under trader
Farmer / Seller Master
seller profile
address
mobile
history
Vehicle Master
vehicle type
vehicle number
owner / driver details
Stall / Shop Master
stall name
block / location
assigned trader
Fee / Charges Master
hamal charge
trolley charge
APMC fee %
commission %
show/hide in bill settings
MODULE 9 — REPORTS & ANALYTICS

Design report screens for:

Gate Reports
daily gate entries
vehicle-wise entries
trader-wise inward stock
commodity-wise inward stock
Trader Reports
daily sales
buyer-wise sales
commodity-wise sales
bill register
stock balance
collection summary
APMC Reports
overall sales
market fee report
fee collection register
outstanding fee report
trader reconciliation report
commodity rate analysis
daily / weekly / monthly dashboards
Analytics ideas:
top commodities by quantity
top traders by turnover
inward vs sold trend
collection efficiency
mismatch heatmap
busiest time of gate entries
busiest traders
average rates by commodity
MODULE 10 — PRINTABLE DOCUMENTS

Design clean print views for:

gate pass
weighbridge receipt
arrival slip
trader bill
market fee receipt
daily charge sheet
trader ledger statement
reconciliation report

Print layout should be:

practical
compact
Gujarati-friendly
thermal-print or A5/A4 friendly
MODULE 11 — NOTIFICATIONS / ALERTS

Design alert system for:

mismatch stock alert
pending fee collection
low / high rate warning
incomplete gate entry
unpaid bills
overdue trader payment
unusual sales pattern
duplicate vehicle entry
MODULE 12 — LANGUAGE SYSTEM

The UI must support:

Gujarati
Hindi
English

Design language switcher prominently.
Mock at least some screens showing:

Gujarati interface
Hindi interface
English interface

All master data should support multilingual labels:

commodity names
field labels
menu labels
print views
MODULE 13 — TRADER APP UX IMPROVEMENTS FOR SPEED

This is extremely important.
Design the trader app with these ideas:

quick commodity tiles
favorite items
recent items
large buttons
swipe to repeat last rates
fast add line item
numeric keypad optimized
one-tap duplicate previous line
suggested rates from recent sale
quick buyer selection
quick unpaid / paid toggle
auto-calculate totals
auto-save draft bill
offline-first style behavior
sound / vibration confirmation after save
minimal navigation depth
“rush mode” billing screen

The billing screen should feel like a market operator tool, not a slow corporate form.

MODULE 14 — WEB INFORMATION ARCHITECTURE

Create a clean left sidebar web layout with sections such as:

Dashboard
Gate Entry
Weighbridge
Slips / Receipts
Traders
Farmers / Sellers
Commodity Master
Daily Charge Sheet
Sales Monitoring
Reconciliation
Fee Collection
Reports
Accounting
Settings
User Management

Top bar should include:

language switcher
date filter
notifications
search
user profile
MODULE 15 — MOBILE APP INFORMATION ARCHITECTURE

Create bottom navigation for trader app:

Home
New Sale
Stock
Ledger
More

Inside More:

reports
settings
users
language
print/share
logout
7. Suggested Screens to Generate

Create a connected set of high-fidelity UI mockups including:

Web:
Login screen
APMC office dashboard
Gate dashboard
New gate entry form
Weighbridge entry screen
Gate slip preview / print screen
Gate register table
Trader master list
Trader detail profile page
Trader-wise stock and sales analytics
Reconciliation dashboard
Commodity master
Daily charge sheet entry page
APMC fee collection page
Collection receipt page
Reports dashboard
Accounting / ledger screen
User management screen
Multilingual settings screen
Mobile App:
Trader login
Trader home dashboard
Rush mode quick sale entry
Commodity quick-pick screen
Buyer selection screen
Bill preview screen
Payment received screen
Buyer ledger
Inward vs sold stock screen
Today summary screen
Staff / sub-user screen
Language switch screen
8. Data Visualization Guidance

Use realistic data cards, such as:

Today inward stock: 12,450 kg
Total sale today: ₹4,86,500
APMC fee today: ₹4,865
Active traders today: 48
Mismatch alerts: 5
Pending fee collection: ₹1,24,600

Use realistic tables with:

trader name
commodity
inward qty
sold qty
balance
total sale
fee due
status
9. Important Functional Logic to Reflect in UI

Reflect these rules in design:

1% APMC fee on total stock sale value
5% trader commission on total bill value
hamal charge ₹3
trolley charge ₹5
trolley charge may be hidden from printed bill if needed
one trader can have multiple users
stock inward comes from gate entry
trader sales should match inward stock
fee collected every 15 days
daily charge sheet contains commodity min and max rates
10. UX Must-Have Notes

Do not design a slow, dropdown-heavy ERP.

Must show:

speed-first entry
simple Gujarati-friendly UX
trader-friendly mobile UI
office-friendly analytics web UI
clear print-ready slips
easy-to-read dashboards
practical tables
compact but premium design
real-world mandi workflow understanding
11. Final Figma AI Output Expectation

Generate a complete design system and connected UI flow for the APMC product.

Include:

reusable components
cards
tables
filters
modals
forms
print layouts
mobile and web consistency
multilingual UI treatment
realistic government + market operations feel

The final design should look like a serious real product for APMC market digitalization, combining:

operational speed
mandi practicality
clean modern software UX
strong analytics for officers
simple fast mobile experience for traders