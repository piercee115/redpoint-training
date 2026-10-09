Once your Stripe Standard Account is integrated with Redpoint, you can pair your BBPOS WisePOS E Credit Card Terminals to Redpoint and then assign them to your Registers.

**IMPORTANT: If your Card Readers are currently in use with your existing software, DO NOT PAIR UNTIL YOUR GO LIVE DATE.  Pairing before your Redpoint Go Live date will break its connection to your existing software**  
 

1.  **Generate a new pairing code on the Stripe card terminal.**   
      
    Swipe right from the left edge of the reader screen to reveal a **Settings** button.   
    Tap the **Settings** button and enter the admin PIN `07139`  
    Select Generate Pairing Code. You will enter this code in Redpoint.  
      
    _See article for steps to access these settings here:_   
    _https://docs.stripe.com/terminal/payments/setup-reader/bbpos-wisepos-e_  
      
     
2.  **In Redpoint, enter the Generated code from the device:**  
      
    Manage > Organization & Facility Settings > Payment Methods.    
    Expand the Stripe payment method row  
    Click Register New Terminal  
      
    The Friendly Name can be anything you want that makes the device identifiable.    
    ![](/images/modules/wisepos-reader-pairing.png)  
      
       
       
       
    **3\. Assign the device to the** **Register**   
      
    Manage > Organization & Facility Settings > Point of Sale > Registers.  
    Edit Register and Assign Card Terminal  
    ![](/images/modules/att-42763918471571.png)  
       
     

**4\. Test the Device**

Sell yourself something at the POS and charge to credit card. 

View the invoice and payment in your customer record. 

Void the invoice AND the payment.  Void is possible because same-day the payment has not yet settled.