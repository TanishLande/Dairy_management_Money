# DairyBook Owner's Manual 🥛📖

> **Welcome to DairyBook!**  
> This guide is written for you—the dairy owner. It explains step-by-step how to manage your daily orders, stock, daily cash, customer khata books, and payment reminders in simple, practical language.

---

## Table of Contents
1. [Logging In & Getting Started](#1-logging-in--getting-started)
2. [Daily Morning Routine: Enter Daily Orders](#2-daily-morning-routine-enter-daily-orders)
3. [Daily Evening Routine: Record Daily Ledger](#3-daily-evening-routine-record-daily-ledger)
4. [Managing Customers & Special Rates](#4-managing-customers--special-rates)
5. [Month-End Routine: Khata & Closing the Month](#5-month-end-routine-khata--closing-the-month)
6. [Collecting Dues & Sending Reminders](#6-collecting-dues--sending-reminders)
7. [Reports & Business Analytics](#7-reports--business-analytics)
8. [Settings, Templates & Data Backup](#8-settings-templates--data-backup)
9. [Using DairyBook as a Mobile App (PWA)](#9-using-dairybook-as-a-mobile-app-pwa)

---

## 1. Logging In & Getting Started

1. Open DairyBook in your mobile or computer browser.
2. Enter your **Owner Email** and **Password**.
3. Once logged in, you land on the **Executive Dashboard**, showing:
   - Today's deliveries, billing, and milk procurement.
   - This month's total billed, collected, and pending dues.
   - Quick action buttons to jump straight to order entry or ledger entry.

---

## 2. Daily Morning Routine: Enter Daily Orders

> **When**: Every morning before distribution or delivery boys leave.  
> **Route**: `/daily-orders` (Tap **Orders** on the bottom navigation).

### Steps to Enter Orders:
1. **Check the Date**: Defaults to today (IST). You can use `< Prev Day` or `Next Day >` to view or edit other days.
2. **Copy Yesterday (Optional)**: If today's delivery is similar to yesterday's, tap **"Copy yesterday's orders"**. It fills all customer quantities instantly!
3. **Adjust Quantities**:
   - **On Mobile**: Each customer appears as a card. Tap `+` or `-` to adjust in comfortable **0.5 unit steps** (e.g., 1.0 L, 1.5 L, 2.0 L), or type directly in the box.
   - **On Desktop**: A fast grid layout allows rapid numeric keyboard entry across all products.
   - Customers with `0` quantity are automatically skipped.
4. **Quick Add Customer**: If a new customer asks for milk today, tap **"+ Quick Add"**, enter their name and phone, and immediately enter their milk quantity.
5. **Check Summary**:
   - The sticky footer shows total litres of Cow Milk, Buffalo Milk, Paneer (kg), Curd (kg), etc.
   - Use this to prepare your milk cans and pack delivery crates accurately.
6. **Save**:
   - Tap **"Save Day Orders"**.
   - Your customer monthly khatas update automatically in real-time.
   - You can also tap **"Print Summary"** to print a delivery sheet for your delivery staff.

---

## 3. Daily Evening Routine: Record Daily Ledger

> **When**: Every evening after evening counter sales and delivery collections.  
> **Route**: `/daily-ledger` (Tap **Ledger** on bottom navigation).

### Steps to Record Evening Cashflow:
1. **Select Today's Date**.
2. **Enter Figures**:
   - **Stock Purchased (Procurement Cost)**: Total money paid to farmers or dairy federation for today's milk procurement (e.g., ₹18,000).
   - **Cash Received**: Cash collected in the counter drawer today.
   - **UPI Received**: Money received via Google Pay, PhonePe, Paytm, or QR code.
   - **Card / Debit Card**: Money swiped on card machines.
   - **Other Expenses**: Any incidental expense (tempo diesel, ice blocks, electricity, shop repairs).
   - **Notes**: E.g., *"Morning batch 350L + tempo fuel ₹500"*.
3. **Review Computed Context**:
   - **Total Billed Today**: Automatically calculated from morning orders.
   - **Total Money Collected**: Sum of Cash + UPI + Card.
   - **Added to Pending Receivables**: Billed minus Collected (uncollected milk dues).
   - **Net Cashflow**: Money Received minus Procurement Cost minus Expenses.
4. **Save**: Tap **"Save Day Ledger"**.

---

## 4. Managing Customers & Special Rates

> **Route**: `/customers`

- **Adding a Customer**: Tap **"+ Add Customer"**. Enter name, phone, area, preferred language (**English, Hindi, or Marathi**), and any initial opening balance.
- **Language Preference**: When you select Hindi or Marathi, payment reminders sent to this customer will automatically be in their preferred mother tongue.
- **Special Rates (For Hotels & Bulk Buyers)**:
  - Open any customer -> go to the **Special Rates** section.
  - Set custom product rates (e.g., Cow Milk at ₹58/L instead of standard ₹62/L).
  - All future orders for this customer will automatically calculate at their special rate without affecting other customers.

---

## 5. Month-End Routine: Khata & Closing the Month

> **When**: End of the calendar month (e.g., 30th/31st of the month, or 1st of next month).  
> **Route**: `/monthly-khata`

### Understanding the Math:
For each customer, DairyBook computes:
$$\text{Opening Balance (from last month)} + \text{Total Billed This Month} - \text{Advance Paid} - \text{Payments Received} = \text{Closing Balance}$$

- **Paid (Green)**: Customer has cleared all dues (₹0.00 balance).
- **Partially Paid (Amber)**: Customer paid part of the bill (e.g., paid ₹2,200 of ₹2,500; pending ₹300).
- **Unpaid (Red)**: No payment received yet.
- **Advance / Credit (Blue)**: Customer paid extra in advance (negative balance carried forward).

### Recording a Payment:
1. Click **"Record Payment"** next to the customer.
2. Enter the amount, payment mode (**Cash, UPI, Card, Bank, or Advance**), payment date, and reference.
3. Tap **"Save Payment"**. The customer's balance updates immediately.

### Sharing Customer Statement on WhatsApp:
- Click on any customer's row to open their **Monthly Statement**.
- Tap **"Share on WhatsApp"** to open a ready-to-send WhatsApp message with day-by-day delivery items and running balance.
- Tap **"Download PDF"** to print or send an official paper bill.

### Closing the Month:
1. Once all orders for the month are entered, tap **"Close Month"** at the top.
2. DairyBook will:
   - Freeze all orders and bills for the month so they cannot be accidentally changed.
   - Automatically carry forward each customer's pending dues or advance credits as the **Opening Balance** for the new month.
3. *Made a mistake?* You can tap **"Reopen Month"** anytime to unlock the month for edits.

---

## 6. Collecting Dues & Sending Reminders

> **Route**: `/pending-dues`

This screen helps you recover stuck money (e.g. when ₹2.5 Lakh was billed, ₹2.2 Lakh was collected, and ₹30,000 is still pending).

### Ageing Buckets & High-Risk Badges:
- **0–15 Days**: Fresh bills.
- **16–30 Days**: Due for payment.
- **31–60 Days**: Overdue.
- **60+ Days (High Risk)**: Long overdue debt.
- Customers with large pending balances or long overdue times receive a **High Risk** badge.

### Sending Reminders:
1. **Send Single Reminder**: Tap the WhatsApp icon on any customer's row. It opens WhatsApp Web or WhatsApp mobile with a prefilled message in their chosen language (English, Hindi, or Marathi).
2. **Send Reminders to All Pending**:
   - Tap **"Send Reminders to All Pending"**.
   - A preview screen shows the list of eligible customers and their exact pending amounts.
   - Uncheck anyone you don't want to remind.
   - Confirm to send.
   - **Cooldown Protection**: Customers reminded within the last 3 days are automatically protected to prevent spamming them.

---

## 7. Reports & Business Analytics

> **Route**: `/reports`

Access four comprehensive business reports with custom date ranges, print buttons, and CSV downloads:
1. **Monthly Profit Overview**: Revenue billed minus stock purchased minus expenses = Net Dairy Profit.
2. **Product Sales**: Daily demand and revenue for Cow Milk, Buffalo Milk, Curd, Paneer, Ghee, Butter, etc.
3. **Customer Statements**: High-volume customer rankings and collection histories.
4. **Payment Modes**: Breakdown of Cash vs UPI vs Card collections.

---

## 8. Settings, Templates & Data Backup

> **Route**: `/settings`

- **Dairy Profile**: Update your Dairy Name, Phone, Shop Address, and **UPI ID** (which is automatically included in reminder messages).
- **Template Editor**: Customize your reminder messages in English, Hindi, and Marathi with placeholders like `{customer_name}`, `{pending_amount}`, and `{upi_id}`.
- **System Audit Logs**: View a complete, tamper-proof record of every sensitive action (month closed, payments edited, settings changed).
- **Data Export & Backup**:
  - Tap **"Download ZIP (CSVs)"** to download your complete database as an Excel-ready ZIP archive.
  - Tap **"Download JSON Backup"** for a complete database backup.

---

## 9. Using DairyBook as a Mobile App (PWA)

DairyBook is built as an **Installable Progressive Web App (PWA)**:
1. Open DairyBook in Google Chrome (Android) or Safari (iPhone).
2. Tap the browser menu (`⋮` or Share icon) -> Select **"Install App"** or **"Add to Home Screen"**.
3. A **DairyBook icon** will appear on your phone's home screen alongside WhatsApp and PhonePe.
4. It opens fullscreen without browser bars, exactly like a native app.
5. **Offline Safety**: If you lose mobile internet connection while entering orders in the field, DairyBook will warn you clearly with an offline banner and pause saving until connection is restored, ensuring zero data loss.
