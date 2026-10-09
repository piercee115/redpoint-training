Overview
========

In Redpoint HQ, the ticket system is a way to manage and organize the communication with your customers all in one shared interface. Staff (with enabled permission) can reply to customers via public comments, and communicate internally with private comments.  

A ticket is created whenever a customer uses the Contact Us button in your customer portal or when a customer takes action on a contract (freeze, thaw, cancel, terminate).  

Tickets are attached to your customer records, so your customer communication stays organized and accessible all within Redpoint.

The ticket system utilizes an email address of your choice as a pass-through for tickets.

  
**There are 2 ways to configure your designated email address with the ticket system:**

1.  **Create a Group or Shared Inbox**
    *   This option will set up a Group or Shared Inbox with a unique email address for each location. This email will be used for all transactional emails within Redpoint HQ.
2.  **Forward Only Ticket Responses**
    *   With this option, ticket responses would pass through the inbox and forward back to tickets, BUT emails sent directly to the email address would stay in the inbox and need to be responded to from the inbox (they would not forward to tickets).
    *   This option can be used to "test" the ticket system before Go Live since only tickets initiated in the ticket system will forward. The inbox itself remains untouched and usable in its current process.

Setting up your Ticket System (with Redpoint HQ)
================================================

1.  Decide which email(s) to use and which configuration option you prefer. 
    *   Multigym: preferable to use a separate email for each location. If using the same for each location, then tickets will route to a single facility.
    *   It is recommended to use a new email address.
2.  Contact Redpoint! We will assist in configuring the connection.  
    **You will need access to the Admin Center/ Console or inbox of the emails you want to use.**  
3.  Redpoint will set up time with you for configuration. During that process we will:
    *   Send a validation email to each inbox to connect your email to our system  
         _**Make sure you have access to the inbox(es) when we meet**_
    *   Provide a tickets email address and ticket string that will be added in **Manage > Organization & Facility Settings > Email**  
         

![](/images/modules/att-45604833734035.png)

Configuring the Email Provider
==============================

Once the the email provider is configured you'll need to provide Redpoint HQ with the Email address(es) you set up. 

Google Mail
-----------

### **Option #1: Set up a Google Group (Recommended)**

1.  Log into your Google Admin Console
2.  Go to Directory > Groups
    *   Create a new Group
        *   Each facility will need its own group with a unique group email address
3.  Enable **Who Can Post: External**
4.  Add a Member
    *   Add your internal ticket email, provided by Redpoint HQ, found in Manage > Org & Facility Settings > Facility:\[location\] > Email > T‌i‌c‌k‌e‌t‌s‌:‌ ‌F‌o‌r‌w‌a‌r‌d‌i‌n‌g‌ ‌E‌m‌a‌i‌l‌ ‌A‌d‌d‌r‌e‌s‌s
    *   This internal ticket email should be the only member in the group.  

![](/images/modules/att-45619751927315.png)

**Ensure the following settings are configured to Post Replies to a Group.** 

This ensures that replies to the google group address will forward correctly back to the ticket system

*   Sign in to Google Groups and navigate to the specific group.
*   Click on **Group settings** from the left-hand menu.
*   Go to **Email options**.
*   Find the **Post replies to** setting.
*   Choose **Post replies to a group** (should not be author or sender)
*   Click **Save changes**  
     

### **Option#2: Forward ONLY Ticket replies (Advanced Setting)**

Add the Forwarding Address from Redpoint HQ as a forwarding address option on this account (see steps above but do not set to forward all)

1\. Add a Filter: Click Show Search Options to the right of "Search mail"

2\. In the field "Has the words" paste in the Tickets Email Forwarding Email Key String (Get it from Redpoint HQ > Manage > Organization & Facility Settings > General)

3\. Click: Create Filter

4\. Check: Skip the Inbox

5\. Check: Forward it to the forwarding email provided by Redpoint HQ (Manage > Organization & Facility Settings > General)

6\. Click: Create Filter  
  
 

![](/images/modules/att-38014008927635.png)

Microsoft 365
-------------

### **Forwarding Emails on a Shared Inbox**

After setting up business emails in Redpoint, forwarding tickets can then be configured in the Microsoft 365 Mailbox Admin Center.

1.  Navigate to **Shared Mailboxes** and Select the email address that will be receiving tickets.

2.  Select the shared inbox for incoming tickets and Edit Email Forwarding. Input the email address created for the ticket inbox. (i.e. abc@organization-tickets.rphq.com)

![](/images/modules/att-38014008931731.png)

3.  Now go the Microsoft 365 Mailbox Admin Center 
4.  In the Security menu OR via the Other Features tab, select a defender url and add new.

![](/images/modules/att-42064070079891.png)

4. 

![](/images/modules/att-42064358906515.png)

3.  This will bring you to Microsoft Defender Settings.
4.  In the side menu, select the **Email and collaboration (Dropdown Menu)**. Select **Policies & Rules > Threat Policies > Anti-Spam Policies**

![](/images/modules/att-38105491241875.png)

5.  Use the '**+**' sign to create a new Custom Policy.
    *   Policy Name should be: **Redpoint Tickets**
    *   Apply to Outbound Email
    *   Set Restrictions based on Screenshot

6.  When you are done, select **Save**. If set up correctly, Custom Policy for Redpoint Tickets should appear in the following screen:

![](/images/modules/att-41267487469843.png)

Assign Ticket Permissions
=========================

Permissions can be assigned to staff to allow/disallow ticket responses.

See Roles and Permissions Outline for more information on setting up staff permissions.

Custom Permissions can also be assigned for accessing and editing Tickets. 

*   It is recommended to instead assign permissions to a role, rather than as custom permissions.

In Manage > Staff, Roles, and Permissions > Manage Staff ‘Roles’ (Tab) OR ‘Edit’ Specific Staff’s Custom Permissions (not recommended)

![](/images/modules/att-38014042510867.png)

Changing/Editing Ticket Settings
================================

Create Ticket Custom Attribute
------------------------------

Manually change how Tickets are organized/categorized in a grid by adding custom attribute fields.

In Manage Menu > Organization & Facility Settings > Tickets (Dropdown) > Custom Attributes > Create Ticket Custom Attributes

![](/images/modules/att-38014025207187.png)

Custom attributes allow you to tailor how ticket details are displayed and organized. You can manage these settings under **Edit Attributes**.

#### Attribute Settings:

*   **Attribute Name:** The label that will appear in the Customer Grid when viewing or editing ticket details.
    
*   **Attribute Type:** Choose how the attribute will be presented:
    
    *   **List:** A dropdown menu with predefined options.
        
    *   **Text:** A text box for free-form responses.
        
    *   **Toggle-Button:** A radio-button style toggle for simple yes/no or status selections.
        
*   **Help Hint:** A staff-facing note or description to guide the use of the attribute.
    
*   **Attribute Configuration:** Set how and when the attribute expires:
    
    *   **No Expiration:** The attribute remains indefinitely.
        
    *   **Fixed Expiration:** Expires at a specific date and time.
        
    *   **Relative Expiration:** Expires a set time after the attribute is created.
        

![](/images/modules/att-38014025215123.png)

Predefined Ticket Comments
--------------------------

To streamline responses to frequently asked questions, you can create predefined response lists for use in tickets. You can create a single list for all facilities or separate lists per facility, depending on your needs.

Once the list is created, click the List Name to open it and begin adding your predefined responses.

#### How to Set Up Predefined Ticket Comments:

1.  Go to the **Manage** menu
    
2.  Navigate to **Organization & Facility Settings**
    
3.  Click **Lists** (dropdown) > **Administrative Lists** (dropdown)
    
4.  Select **Predefined Ticket Comments**
    

![](/images/modules/att-38014956897555.png)

Contact Us Form Auto-reply
--------------------------

You can create custom automated email replies that are sent when a ticket is submitted through the 'Contact Us' form.

#### To configure this:

1.  Go to the **Manage** menu
    
2.  Select **Notifications**
    
3.  Click on the **Templates** tab
    
4.  Open the **Tickets** dropdown
    
5.  Choose **'Contact Us' Ticket Received**
    

![](/images/modules/att-38014956911763.png)

By default, the Master Toggle for Ticket Notifications is set to "ON" at the facility level.

#### To view or adjust this setting:

1.  Go to the **Manage** menu
    
2.  Select **Notifications**
    
3.  Click the **Settings** tab
    
4.  Use the **Facility** dropdown to select the desired location
    
5.  Locate the **Ticket Notifications** section for **'Contact Us'**  
      
     
    

![](/images/modules/att-38014956922003.png)

Optional Settings
=================

Optional: Auto-Resolve Tickets Without Comments
-----------------------------------------------

A ticket is created anytime a customer takes action on a contract (freeze, thaw, terminate, cancel).  
  
**With this toggle on, only the actions with a comment attached will appear in tickets.** Tickets without comments will automatically be resolved so your staff does not see them but you can search for them.  
  
 

![](/images/modules/att-38014008948627.png)

Optional: Ticket Notification Emails for Assigned Staff
-------------------------------------------------------

Notification emails are sent to the email address listed on the staff member's customer record. To maintain customer confidentiality, this should be a company-issued email address, not a personal one.

Notification emails are sent:

*   When a staff member is **assigned** to a ticket
    
*   When there is **activity** on tickets they are assigned to (e.g., customer responses or internal updates)
    

The ticket MUST be responded to from within the ticket system.  The notification is only a notification.

**Permission Required: Receive Ticket Activity Emails** permission enabled under Ticket Permissions to receive these notifications.

Administrator accounts: Edit the staff record and add permission on Custom Permissions

![](/images/modules/att-43091874120211.png)

Incoming Emails: Blocked
========================

Incoming emails are not automatically converted into tickets if the sender is unrecognized or the content appears suspicious. These messages are routed to the Blocked tab for review.

From the Blocked tab, you can choose to:

*   Create a Ticket from the email, or
    
*   Delete the email if it’s spam or irrelevant
    

Emails from 'complaints@us-west-2.email-abuse.amazonses.com'
------------------------------------------------------------

Emails from this address are delivered because the user has marked the email as SPAM.    
  
  
 

Incoming Emails: All
====================

Use the Incoming Emails tab to review all received messages. Here, you can:

*   View the original email content
    
*   See if and when a ticket was created
    
*   Access a full correspondence log
    

Click to expand any email to view the email body and detailed communication history.

![](/images/modules/att-38014922587539.png)

Ticket Reporting
================

Track received tickets and see how many were automatically resolved versus those that required a staff response. This chart helps visualize ticket volume and response efficiency over time.

#### To access this data:

1.  Go to the View menu
    
2.  Select Charting
    
3.  Click the Redpoint Insights tab
    
4.  Open the Tickets dropdown
    
5.  Choose Received
    

![](/images/modules/att-38014922590867.png)