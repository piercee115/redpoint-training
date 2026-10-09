This example is for managers setting up new cash registers. For a look at the workflow on how to close out and count a cash drawer, follow this link here.

Overview
========

Registers are a way of labeling a workstation. Register Names get assigned to Seats, and all invoices and payments taken at the workstation using the seat get labeled as having been received through that register. You will likely want to make a Register name for each of your front desk computers used for Point of Sale.  
  
In addition to the Register names you create, Redpoint has a built in "Back Office" register and a "Storefront" Register. 

*   The Back Office Register is the one assigned to User Seats, and can also be assigned to Workstation seats if desired.
*   The Storefront register is specifically for transactions completed through the storefront - so through your Web and Kiosk storefronts online and at kiosks in the gym.  
    

Go to: **Manage \> Organization & Facility Settings > Facility:\[Name\] \> Point of Sale \> Registers \>  
Add New Register**

  
Repeat in each location for multi-location gyms.

![](/images/modules/att-37192701629971.png)

**Configuration Fields**
------------------------

Configure the following for each register:

1.  **Code** is shown in POS history next to the facility name and in other reporting.
2.  **Label** is shown in the top right corner of the Redpoint screen.
3.  **Description** is a reminder up to you.
4.  **Card Terminal** is a setting for registers that have a credit card terminal attached, such as a front desk register. Codes will appear once the Payments Integration is complete. For all other registers that do not have a terminal attached (e.g., back office), leave this as None.
5.  **Register Counts** control where the cash rung up at this registers should be recorded.  Leave as NONE if this register has it's own drawer.

![](/images/modules/att-36156587103251.png)

Multiple Registers Sharing a Single Cash Drawer
-----------------------------------------------

If you have 2 or more registers pointing to a single cash drawer, set per the following example:

*   On Register 1 leave Register Counts as NONE. This is the register where the cash will be counted at Closing/z-out.
*   On Register 2, select Register Counts as Register 1.
*   This means all cash and check transactions done via Register 2 will be counted and under Register 1's cash count at z-out.