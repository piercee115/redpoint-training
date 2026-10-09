# scripts/build_quizzes.py
import json
import os

# Categories and their 66 modules

POOLS = {}

# ==========================================
# 1. FRONT DESK & POS (14 modules)
# ==========================================

POOLS["front-desk-product-price-adjustment-within-the-cart"] = [
    {
        "id": "fd-price-adj-1",
        "scenario": "A customer brings a chalk bag with a damaged tag to the desk. The shift supervisor authorizes a one-time $4 discount for this transaction.",
        "question": "Which action applies the price override to this sale without altering the permanent catalog price for other registers?",
        "options": [
            {
                "text": "Select the item row inside the active POS Cart, enter the adjusted unit price in the line drawer, and confirm.",
                "isCorrect": True,
                "explanation": "Adjusting the line item directly in the active cart overrides the price only for this specific receipt.",
            },
            {
                "text": "Open the Products Module, edit the master SKU retail price, save changes, and remember to revert it after checkout.",
                "isCorrect": False,
                "explanation": "Editing master product settings permanently alters the catalog price gym-wide for all future sales.",
            },
            {
                "text": "Ring up the item at regular retail price and issue a separate negative miscellaneous fee line on the receipt.",
                "isCorrect": False,
                "explanation": "Adding miscellaneous fee lines distorts sales reporting and inventory reconciliation.",
            },
        ],
    },
    {
        "id": "fd-price-adj-2",
        "scenario": "A front desk trainee needs to apply a 15% promotional discount to a customer's climbing harness purchase.",
        "question": "What happens in Redpoint if staff edit the unit price directly in the cart versus applying a discount percentage?",
        "options": [
            {
                "text": "Both methods adjust only the active cart receipt, but discount percentages explicitly retain the original MSRP for accounting reports.",
                "isCorrect": True,
                "explanation": "Discount fields preserve original list pricing on the receipt for margin and promotional tracking.",
            },
            {
                "text": "Entering a discount percentage requires physical manager override on the cash drawer.",
                "isCorrect": False,
                "explanation": "In-cart discounts follow software permission roles, not physical drawer keys.",
            },
            {
                "text": "Direct unit price edits permanently change the wholesale vendor cost of the item.",
                "isCorrect": False,
                "explanation": "Cart price adjustments have no effect on backend vendor cost records.",
            },
        ],
    },
    {
        "id": "fd-price-adj-3",
        "scenario": "A customer decides not to purchase a discounted chalk bag after staff already adjusted its unit price in the cart.",
        "question": "What is the fastest way to revert the item to standard retail pricing or remove it from the cart?",
        "options": [
            {
                "text": "Click the line item inside the cart and tap 'Reset to Catalog Price' or swipe/click Delete to remove the row.",
                "isCorrect": True,
                "explanation": "Line items in the active cart can be reset to default catalog pricing or removed with one click.",
            },
            {
                "text": "Close the browser tab and log out of the workstation to clear the current transaction.",
                "isCorrect": False,
                "explanation": "Cart items can be easily removed or reset without closing the browser session.",
            },
            {
                "text": "Charge the customer full price and process an immediate refund invoice.",
                "isCorrect": False,
                "explanation": "Unwanted items should simply be removed from the active cart before taking payment.",
            },
        ],
    },
]

POOLS["front-desk-customer-payments-made-in-advance-pre-payment-to-account"] = [
    {
        "id": "fd-prepay-1",
        "scenario": "A parent visits the front desk and wants to prepay $150 onto their child's profile to cover gear rentals and day passes over summer.",
        "question": "What is the proper procedure in Redpoint to record these funds when no open invoice currently exists?",
        "options": [
            {
                "text": "Add the customer to the cart with no items, click 'Make a Payment', enter the amount, and tender the transaction.",
                "isCorrect": True,
                "explanation": "Making an account payment with an empty cart posts the received funds directly to the customer's unapplied account credit balance.",
            },
            {
                "text": "Create a future-dated draft contract for summer day passes and leave the invoice status in an open pending state.",
                "isCorrect": False,
                "explanation": "Draft contracts do not collect or hold liquid customer account credit.",
            },
            {
                "text": "Sell a custom retail gift card SKU and record the parent's phone number as the card code.",
                "isCorrect": False,
                "explanation": "Account pre-payments should be posted directly to the customer profile balance, not as proxy gift cards.",
            },
        ],
    },
    {
        "id": "fd-prepay-2",
        "scenario": "A climber has an existing $50 advance payment credit on their account and purchases a $30 chalk bucket at the desk.",
        "question": "How does Redpoint utilize this credit balance during the checkout tender step?",
        "options": [
            {
                "text": "Select 'Account Credit / Advance Balance' as the payment method, which automatically deducts $30 and leaves a $20 remaining credit.",
                "isCorrect": True,
                "explanation": "Account credit tender draws down the stored customer balance and updates the profile ledger immediately.",
            },
            {
                "text": "Staff must refund the $50 back to the customer's credit card and charge the full $30 as a new cash transaction.",
                "isCorrect": False,
                "explanation": "Redpoint allows direct deduction from available customer credit balances at point of sale.",
            },
            {
                "text": "Advance balances can only be applied to annual membership contracts, not retail merchandise.",
                "isCorrect": False,
                "explanation": "Unapplied account credits can be used toward any valid POS invoice, retail item, or service.",
            },
        ],
    },
    {
        "id": "fd-prepay-3",
        "scenario": "A customer moves out of state and requests a refund of their remaining $75 unapplied advance payment balance.",
        "question": "What is the proper accounting workflow to refund an unapplied account credit balance?",
        "options": [
            {
                "text": "Navigate to Customer > Account Balance / Payments tab, select 'Refund Credit Balance', and tender back to original card or approved payout.",
                "isCorrect": True,
                "explanation": "Refunding through the credit balance manager balances the customer liability ledger and records the payout.",
            },
            {
                "text": "Create a miscellaneous retail line for $75 with a negative unit price and tender cash from the drawer.",
                "isCorrect": False,
                "explanation": "Fake inventory lines distort sales reporting and fail to clear customer balance records.",
            },
            {
                "text": "Advise the customer that advance credit balances expire upon departure and cannot be refunded.",
                "isCorrect": False,
                "explanation": "Unearned advance customer deposits are refundable liabilities subject to gym refund policies.",
            },
        ],
    },
]

POOLS["front-desk-closing-the-register-reconcile-at-close"] = [
    {
        "id": "fd-close-1",
        "scenario": "At the end of your closing shift at Register 1, you count the physical currency in the drawer before submitting the register closeout.",
        "question": "How does Redpoint calculate cash over/short discrepancies during the close register workflow?",
        "options": [
            {
                "text": "Staff enter the exact physical cash counted by denomination, and Redpoint compares it against the expected cash ledger.",
                "isCorrect": True,
                "explanation": "Entering raw physical counts enables Redpoint to audit actual cash on hand against processed receipts.",
            },
            {
                "text": "Staff manually calculate differences against the printed shift slip and key in only the net discrepancy variance.",
                "isCorrect": False,
                "explanation": "Redpoint computes variances automatically once physical denomination counts are entered.",
            },
            {
                "text": "Redpoint automatically assumes physical cash equals theoretical totals unless the manager overrides the batch.",
                "isCorrect": False,
                "explanation": "Automated cash assumptions undermine audit integrity and prevent detecting cash drawer variances.",
            },
        ],
    },
    {
        "id": "fd-close-2",
        "scenario": "During shift checkout, the cash drawer fails to open automatically when tendering a cash transaction.",
        "question": "Which hardware interface is directly responsible for triggering the drawer kickout pulse?",
        "options": [
            {
                "text": "The receipt printer connection via RJ11 cable, which sends an electrical signal when a receipt print job fires.",
                "isCorrect": True,
                "explanation": "Cash drawers connect to and receive kickout trigger pulses through the receipt printer's RJ11 port.",
            },
            {
                "text": "The barcode scanner USB controller, which triggers a macro pulse upon decoding standard currency barcodes.",
                "isCorrect": False,
                "explanation": "Barcode scanners only capture input characters into software text fields.",
            },
            {
                "text": "The payment terminal Ethernet port, which relays a drawer kickout signal upon completing cash tender.",
                "isCorrect": False,
                "explanation": "Payment terminals communicate exclusively with card processing gateways, not physical cash drawer solenoids.",
            },
        ],
    },
    {
        "id": "fd-close-3",
        "scenario": "When closing Register 2, the physical cash count shows $20 less than the system expected balance.",
        "question": "What is the proper closing procedure when a drawer discrepancy is identified?",
        "options": [
            {
                "text": "Submit the actual count as counted, enter an explanatory note in the closeout comment field, and alert the shift supervisor.",
                "isCorrect": True,
                "explanation": "Accurate reporting of actual cash with explanatory notes maintains audit transparency for bookkeeping.",
            },
            {
                "text": "Enter the expected system total to balance the drawer on paper and leave a physical note in the drawer.",
                "isCorrect": False,
                "explanation": "Entering false counts is an accounting violation that prevents tracking cash variances.",
            },
            {
                "text": "Transfer cash from another active drawer without logging a drawer transfer transaction.",
                "isCorrect": False,
                "explanation": "Unlogged cash movements corrupt multiple register audit trails simultaneously.",
            },
        ],
    },
]

POOLS["front-desk-example-create-new-register"] = [
    {
        "id": "fd-create-reg-1",
        "scenario": "A manager is setting up a second POS terminal at the front desk. Both terminals will share the same physical cash drawer.",
        "question": "How should the 'Register Counts' setting be configured for Register 1 and Register 2?",
        "options": [
            {
                "text": "Leave Register Counts as NONE on Register 1 (counted at Z-out), and set Register Counts to Register 1 on Register 2.",
                "isCorrect": True,
                "explanation": "Pointing Register 2's Register Counts to Register 1 consolidates cash/check transactions into Register 1's drawer count at close.",
            },
            {
                "text": "Set Register Counts to NONE on both registers and divide cash evenly by hand at shift close.",
                "isCorrect": False,
                "explanation": "Setting both to NONE expects two independent physical drawers to be counted separately.",
            },
            {
                "text": "Set Register Counts on both registers to 'Back Office'.",
                "isCorrect": False,
                "explanation": "Back Office registers are reserved for administrative seats, not shared front desk drawers.",
            },
        ],
    },
    {
        "id": "fd-create-reg-2",
        "scenario": "When configuring a new register in Manage > Org & Facility Settings > Facility > POS > Registers, you see Code and Label fields.",
        "question": "What is the operational purpose of the 'Code' and 'Label' settings in Redpoint?",
        "options": [
            {
                "text": "Code appears in POS history and financial reporting; Label is shown in the top right corner of the Redpoint screen.",
                "isCorrect": True,
                "explanation": "Code provides audit identification in reporting, while Label identifies the active workstation to desk staff.",
            },
            {
                "text": "Code is the staff employee PIN; Label is the receipt printer driver name.",
                "isCorrect": False,
                "explanation": "Registers represent workstations, not staff member logins or printer drivers.",
            },
            {
                "text": "Code is the local IP address; Label is the credit card gateway merchant ID.",
                "isCorrect": False,
                "explanation": "Hardware IPs and merchant IDs are configured in network and payment gateway settings.",
            },
        ],
    },
]

POOLS["front-desk-draft-contracts"] = [
    {
        "id": "fd-draft-1",
        "scenario": "A customer is setting up an EFT membership agreement with multiple add-on family members, but needs 10 minutes to locate proof of residency.",
        "question": "What is the recommended workflow to clear the active register without discarding the entered member information?",
        "options": [
            {
                "text": "Save the agreement as a Draft Contract, allowing staff to recall and resume checkout once documents are ready.",
                "isCorrect": True,
                "explanation": "Draft contracts preserve all configured tiers, enrollees, and custom options safely for later retrieval.",
            },
            {
                "text": "Leave the active cart open on the register screen and tell the queue of climbers to wait until the customer returns.",
                "isCorrect": False,
                "explanation": "Holding open carts blocks the register and creates counter bottlenecks during busy hours.",
            },
            {
                "text": "Process the contract with temporary placeholder data and plan to edit the legal agreement later.",
                "isCorrect": False,
                "explanation": "Processing incomplete contracts triggers erroneous automated billing and invalid liability agreements.",
            },
        ],
    },
    {
        "id": "fd-draft-2",
        "scenario": "A customer returns to the desk 2 hours later ready to finalize a saved draft membership agreement.",
        "question": "Where in Redpoint does staff locate and load the saved draft agreement into the active register?",
        "options": [
            {
                "text": "Search the customer profile, open the Contracts tab, select the Pending Draft, and click 'Load to Cart'.",
                "isCorrect": True,
                "explanation": "Drafts attached to customer profiles can be reloaded directly into the active cart for instant checkout.",
            },
            {
                "text": "Check the local browser download folder for an exported session file and re-upload it.",
                "isCorrect": False,
                "explanation": "Draft contracts are saved in Redpoint's database, not local download folders.",
            },
            {
                "text": "Draft contracts cannot be loaded back into the cart; staff must re-enter all details from scratch.",
                "isCorrect": False,
                "explanation": "Draft contracts are designed specifically to eliminate redundant data entry.",
            },
        ],
    },
]

POOLS["front-desk-edit-draft-contract-within-the-cart"] = [
    {
        "id": "fd-edit-draft-1",
        "scenario": "A front desk cashier has a draft membership contract in the active cart, and the member wants to apply a discount code and add a family member.",
        "question": "How can staff modify promotions and enrollments on the draft contract before tendering?",
        "options": [
            {
                "text": "Click the pencil icon on the contract line in the cart to open the Edit Contract window, which includes General and Customers tabs.",
                "isCorrect": True,
                "explanation": "Only draft contracts can be edited from within the cart using the pencil icon, providing access to General (promotions) and Customers (enrollments) tabs.",
            },
            {
                "text": "Delete the draft from the cart and rebuild the entire membership from the Build menu.",
                "isCorrect": False,
                "explanation": "Draft contracts can be edited directly inside the cart without rebuilding them from scratch.",
            },
            {
                "text": "Apply a manual cart discount to the entire ticket to approximate the promotion.",
                "isCorrect": False,
                "explanation": "Promotions should be applied directly to the contract line item to ensure accurate contract dues terms.",
            },
        ],
    },
    {
        "id": "fd-edit-draft-2",
        "scenario": "Staff modifies registration add-on questions in the Properties / Add-ons tab for a draft contract inside the cart.",
        "question": "What steps must staff take to ensure the changes are committed to the contract in the cart?",
        "options": [
            {
                "text": "Select Edit on the question, make adjustments, click OK, then click 'Accept Changes' and select OK to close.",
                "isCorrect": True,
                "explanation": "Changes in the Edit Contract modal require clicking OK on the item, followed by 'Accept Changes' and OK to save back to the cart.",
            },
            {
                "text": "Refresh the web browser immediately to force automatic background synchronization.",
                "isCorrect": False,
                "explanation": "Refreshing the browser without accepting changes will discard unsaved edits.",
            },
            {
                "text": "Void the draft contract and re-enter all answers during the tender step.",
                "isCorrect": False,
                "explanation": "Voiding deletes the draft rather than saving updated responses.",
            },
        ],
    },
]

POOLS["front-desk-invoices-and-payments"] = [
    {
        "id": "fd-inv-1",
        "scenario": "A member has an open invoice balance of $45 for a gear rental and wants to pay cash at the desk.",
        "question": "How does staff locate and tender payment for the open invoice?",
        "options": [
            {
                "text": "Open the Customer Record > Invoices tab, select the open invoice, and click Pay to load it into the POS tender window.",
                "isCorrect": True,
                "explanation": "Paying from the customer invoices tab ensures the payment settles the specific ledger balance.",
            },
            {
                "text": "Create a new miscellaneous retail line in the active POS cart and charge the customer without opening their profile.",
                "isCorrect": False,
                "explanation": "Selling an unrelated line leaves the original invoice balance unpaid and overdue.",
            },
            {
                "text": "Mark the invoice as an uncollectible bad debt in organization accounting settings.",
                "isCorrect": False,
                "explanation": "Open invoices being actively paid by a customer should be settled through the Payments workflow.",
            },
        ],
    },
    {
        "id": "fd-inv-2",
        "scenario": "A customer with an existing $20 pre-payment credit balance purchases a $15 chalk bag in the POS cart.",
        "question": "How does staff apply the customer's available credit balance to the transaction?",
        "options": [
            {
                "text": "Select 'Account Credit' in the payment tender window to deduct the amount from their stored credit balance.",
                "isCorrect": True,
                "explanation": "Stored account credits are displayed directly in the POS tender window as a valid payment option.",
            },
            {
                "text": "Manually discount the retail item by 100% in the cart line item drawer.",
                "isCorrect": False,
                "explanation": "Discounting distorts sales margins and leaves the customer credit unconsumed.",
            },
            {
                "text": "Instruct the customer that account credits can only be used for membership dues.",
                "isCorrect": False,
                "explanation": "Account credits can be applied toward retail and service purchases at POS.",
            },
        ],
    },
]

POOLS["front-desk-manual-status-changes-freeze-terminate-and-active-statuses"] = [
    {
        "id": "fd-status-1",
        "scenario": "A climber is traveling abroad for 2 months and wants to preserve their legacy grandfathered rate upon return.",
        "question": "Which status change should staff apply to their recurring contract?",
        "options": [
            {
                "text": "Set status to 'Freeze' with specified start and end dates, which applies the maintenance fee while preserving rate terms.",
                "isCorrect": True,
                "explanation": "Freezing suspends facility check-in privileges and applies freeze dues while safeguarding contract pricing.",
            },
            {
                "text": "Set status to 'Terminate' and note the legacy rate in the public member bio field for future staff to reference.",
                "isCorrect": False,
                "explanation": "Termination permanently dissolves the agreement and forfeits grandfathered rate protections in billing runs.",
            },
            {
                "text": "Leave the status as 'Active' and issue a negative recurring manual credit line every week.",
                "isCorrect": False,
                "explanation": "Manual recurring adjustments clutter billing audits and fail to properly restrict door check-in access.",
            },
        ],
    },
    {
        "id": "fd-status-2",
        "scenario": "A family contract holder wants to remove one child who moved away for university, while keeping the remaining 3 family members active.",
        "question": "What is the critical SOP rule when handling multi-person recurring memberships?",
        "options": [
            {
                "text": "Edit the contract, navigate to the Enrollees / Customer tab, and remove the individual enrollee to trigger recalculation.",
                "isCorrect": True,
                "explanation": "Removing an enrollee from the Customer tab updates dues without terminating the remaining active family members.",
            },
            {
                "text": "Apply a Manual Status change to 'Terminate' and immediately sell a new 3-person contract at current rates.",
                "isCorrect": False,
                "explanation": "Manual status termination terminates the entire agreement for all family members.",
            },
            {
                "text": "Delete the child's liability waiver from the system to force an automatic contract drop.",
                "isCorrect": False,
                "explanation": "Deleting waivers violates liability record retention and does not adjust active billing contracts.",
            },
        ],
    },
    {
        "id": "fd-status-3",
        "scenario": "A member who was frozen for 3 months walks into the gym today and wants to resume climbing immediately.",
        "question": "How do you unfreeze and reactivate their recurring membership at the desk?",
        "options": [
            {
                "text": "Open the contract, select 'Reactivate / End Freeze Early', calculate today's prorated dues, and restore full check-in access.",
                "isCorrect": True,
                "explanation": "Reactivating the contract ends the freeze status, calculates immediate prorated dues, and unlocks door access.",
            },
            {
                "text": "Tell the member they must wait until the original scheduled freeze end date before entering the facility.",
                "isCorrect": False,
                "explanation": "Staff can unfreeze members early at any time with appropriate proration.",
            },
            {
                "text": "Create a duplicate profile and sell them a non-member day pass for each visit.",
                "isCorrect": False,
                "explanation": "Reactivating the existing contract preserves member history and resumes standard membership terms.",
            },
        ],
    },
]

POOLS["front-desk-manually-enter-a-credit-card"] = [
    {
        "id": "fd-manual-cc-1",
        "scenario": "A customer calls the front desk to pay for their monthly team dues, so physical card tap/swipe is not available.",
        "question": "What is the correct sequence of steps in the POS Cart to manually enter credit card details in Redpoint?",
        "options": [
            {
                "text": "Click 'Credit Card', choose 'Keyed', select 'Browser Keyed', click 'Complete Sale', enter card info, and click OK.",
                "isCorrect": True,
                "explanation": "The Browser Keyed workflow allows staff to manually key in card information securely when physical terminals cannot be used.",
            },
            {
                "text": "Type the card number and CVV into the customer's account notes tab and select Cash.",
                "isCorrect": False,
                "explanation": "Writing card details in notes violates PCI-DSS compliance and fails to charge the card.",
            },
            {
                "text": "Choose 'Store Credit', mark invoice as pending, and ask the customer to email photos of their card.",
                "isCorrect": False,
                "explanation": "Customers should never email unencrypted credit card credentials.",
            },
        ],
    },
    {
        "id": "fd-manual-cc-2",
        "scenario": "A physical card reader at Register 1 fails to read a customer's damaged card chip.",
        "question": "When is it appropriate to use the 'Browser Keyed' option instead of the physical card terminal?",
        "options": [
            {
                "text": "When a terminal is not present, when taking payment over the phone, or when chip/swipe hardware fails to read the card.",
                "isCorrect": True,
                "explanation": "Browser Keyed serves as a reliable fallback for phone orders and hardware reader malfunctions.",
            },
            {
                "text": "Only when the customer refuses to pay state sales taxes.",
                "isCorrect": False,
                "explanation": "Taxes apply regardless of whether payment is swiped or manually keyed.",
            },
            {
                "text": "Only for transactions totaling over $1,000.",
                "isCorrect": False,
                "explanation": "Browser Keyed can be used for any transaction amount when required.",
            },
        ],
    },
]

POOLS["front-desk-product-search-vs-contract-buttons-at-pos"] = [
    {
        "id": "fd-pos-btn-1",
        "scenario": "A guest approaches the desk to buy a Day Pass. The staff member sees Day Pass options in both Product Search and Quick Buttons.",
        "question": "Why must the staff member select the Day Pass Contract rather than a standalone retail product?",
        "options": [
            {
                "text": "The Contract Plan links the pass to the customer's account and prompts for enrollment so the guest can immediately check in.",
                "isCorrect": True,
                "explanation": "Selling a contract prompts the check-in window and attaches waiver compliance.",
            },
            {
                "text": "Retail products do not print paper receipts.",
                "isCorrect": False,
                "explanation": "All completed POS sales generate receipts.",
            },
            {
                "text": "The cash drawer will not open unless a contract plan is sold.",
                "isCorrect": False,
                "explanation": "Cash drawer triggers depend on payment tender type, not item category.",
            },
        ],
    },
    {
        "id": "fd-pos-btn-2",
        "scenario": "Management wants to prevent front desk trainees from accidentally ringing up contract-associated products incorrectly.",
        "question": "What feature in Redpoint helps alert staff when a product is tied to a contract plan?",
        "options": [
            {
                "text": "Adding a prominent Staff Alert Note to the product settings in Redpoint.",
                "isCorrect": True,
                "explanation": "Staff Alert Notes pop up on screen at POS to guide cashiers during checkout.",
            },
            {
                "text": "Setting the retail product price to $0.00.",
                "isCorrect": False,
                "explanation": "Zero pricing causes inventory and accounting errors.",
            },
            {
                "text": "Disabling the quick button tile on the POS register layout.",
                "isCorrect": False,
                "explanation": "Alert notes provide real-time guidance directly on screen when selecting the item.",
            },
        ],
    },
]

POOLS["front-desk-refund-a-transaction-to-the-same-credit-card-used"] = [
    {
        "id": "fd-refund-1",
        "scenario": "A customer returns defective climbing shoes 3 days after purchase with their receipt and requests a refund to their original Visa card.",
        "question": "How do you ensure the funds return to the original payment token without requiring the customer to re-swipe their card?",
        "options": [
            {
                "text": "Navigate to POS History, locate the original transaction, open the action menu, and select 'Refund Transaction'.",
                "isCorrect": True,
                "explanation": "Refunding directly from POS History references the original tokenized payment gateway charge ID.",
            },
            {
                "text": "Add the shoe SKU to the cart with quantity -1, select Credit Card, and ask the customer to insert their physical card.",
                "isCorrect": False,
                "explanation": "Negative cart sales do not reference original gateway transaction tokens and may fail settlement.",
            },
            {
                "text": "Issue the customer a cash payout from the register and mark the original invoice as bad debt.",
                "isCorrect": False,
                "explanation": "Cash payouts from credit receipts cause drawer cash variances and accounting discrepancies.",
            },
        ],
    },
    {
        "id": "fd-refund-2",
        "scenario": "Two minutes after completing a transaction, staff realize they charged the customer twice for the same day pass on the current open shift.",
        "question": "Why is a 'Void' preferred over a 'Refund' for same-day unsettled errors?",
        "options": [
            {
                "text": "A Void cancels the authorization before nightly batch settlement, preventing merchant processing fees and pending statement holds.",
                "isCorrect": True,
                "explanation": "Voids cancel authorizations prior to batch capture, eliminating merchant interchange fees and customer billing confusion.",
            },
            {
                "text": "A Void automatically charges the customer's secondary card on file to verify payment routing.",
                "isCorrect": False,
                "explanation": "Voids completely cancel pending authorizations and never charge secondary payment methods.",
            },
            {
                "text": "A Refund permanently locks the customer's profile from purchasing day passes for 30 days.",
                "isCorrect": False,
                "explanation": "Refunds do not restrict future purchasing eligibility.",
            },
        ],
    },
    {
        "id": "fd-refund-3",
        "scenario": "A customer purchased 3 day passes on a credit card and asks to refund only 1 pass while keeping the other 2 active.",
        "question": "What is the proper partial refund workflow in POS History?",
        "options": [
            {
                "text": "Select 'Partial Refund' on the specific transaction, check only the single day pass item line, and submit.",
                "isCorrect": True,
                "explanation": "Partial refunds allow item-level selection to refund specific lines while preserving the remainder.",
            },
            {
                "text": "Refund the full transaction and require the customer to re-swipe their card for the other 2 passes.",
                "isCorrect": False,
                "explanation": "Full refund and recharge creates duplicate card processing fees and inconvenient counter delays.",
            },
            {
                "text": "Re-tender the entire invoice as cash and issue change from the drawer.",
                "isCorrect": False,
                "explanation": "Redpoint fully supports line-item partial refunds through the POS history ledger.",
            },
        ],
    },
]

POOLS["front-desk-selling-and-redeeming-gift-cards"] = [
    {
        "id": "fd-gc-1",
        "scenario": "A front desk cashier is adding a Gift Card Quick Button to the POS register screen.",
        "question": "What critical product type distinction must be made when setting up gift card sales in the POS Cart?",
        "options": [
            {
                "text": "Select the Gift Card PRODUCT, not a Gift Card Plan; Gift Card Plans cannot be sold in the Front Desk Cart.",
                "isCorrect": True,
                "explanation": "Gift Card Products are sold in the Front Desk Cart, whereas Gift Card Plans are configured for online Storefront sales.",
            },
            {
                "text": "Select the Gift Card Plan; Products are strictly reserved for physical climbing merchandise.",
                "isCorrect": False,
                "explanation": "Gift Card Plans cannot be added to the front desk cart.",
            },
            {
                "text": "Gift cards do not use products or plans; they are created as miscellaneous payment adjustments.",
                "isCorrect": False,
                "explanation": "Gift cards must be configured as a Product to be sold at POS.",
            },
        ],
    },
    {
        "id": "fd-gc-2",
        "scenario": "A customer wants to pay for a $60 purchase using a $25 gift card and pay the remaining $35 with a credit card.",
        "question": "How should staff tender this split transaction in Redpoint?",
        "options": [
            {
                "text": "Click 'Pay Other Method', select 'Gift Card', enter the card details, check the 'Split Payments' checkbox, and tender the remainder on card.",
                "isCorrect": True,
                "explanation": "Selecting Gift Card and checking Split Payments allows applying the $25 balance and paying the remaining $35 with another tender type.",
            },
            {
                "text": "Manually discount the transaction by $25 and charge $35 to credit card without scanning the gift card.",
                "isCorrect": False,
                "explanation": "Discounting distorts revenue margins and fails to deduct funds from the gift card balance.",
            },
            {
                "text": "Redpoint does not allow split payments involving gift cards; two separate transactions must be rung up.",
                "isCorrect": False,
                "explanation": "Redpoint fully supports split payments across gift cards, cash, and credit cards.",
            },
        ],
    },
    {
        "id": "fd-gc-3",
        "scenario": "A member has a $100 physical gift card and wants to apply it to their account balance to cover next month's EFT membership billing.",
        "question": "What is the proper procedure in Redpoint to apply gift card funds to future billing?",
        "options": [
            {
                "text": "With the cart EMPTY, add the Contract Holder, click 'Make a Payment', enter the amount, and tender using the Gift Card method.",
                "isCorrect": True,
                "explanation": "Making a payment with an empty cart places the gift card amount as an account credit that automatically applies to future billing invoices.",
            },
            {
                "text": "Sell a new recurring membership contract in the cart and swipe the gift card as the recurring billing source.",
                "isCorrect": False,
                "explanation": "Gift cards cannot be stored as automated recurring monthly EFT payment methods.",
            },
            {
                "text": "Staff must wait until the billing date arrives and manually key in the gift card number before midnight.",
                "isCorrect": False,
                "explanation": "Posting an advance payment credit on the contract holder's account handles future billing automatically.",
            },
        ],
    },
]

POOLS["front-desk-tax-exempting-products-and-contracts"] = [
    {
        "id": "fd-tax-ex-1",
        "scenario": "A tax-exempt youth organization is purchasing climbing chalk and harnesses at the front desk.",
        "question": "How does staff mark a product line item as Tax Exempt in the active POS cart, and what permission is required?",
        "options": [
            {
                "text": "Edit the product in the cart (requires 'Cart: Item Advanced Fields' permission), click Edit in Other section, and check 'Tax Exempt'.",
                "isCorrect": True,
                "explanation": "The Cart: Item Advanced Fields permission allows editing line item properties to check the Tax Exempt box.",
            },
            {
                "text": "Change the facility's master tax jurisdiction to 0% in Organization Settings before checkout.",
                "isCorrect": False,
                "explanation": "Organization settings alter taxes facility-wide for all transactions, not individual customer sales.",
            },
            {
                "text": "Apply a manual discount equal to the sales tax percentage on the cart line item.",
                "isCorrect": False,
                "explanation": "Discounting alters the taxable retail price rather than legally marking the transaction tax-exempt.",
            },
        ],
    },
    {
        "id": "fd-tax-ex-2",
        "scenario": "A school group is setting up a membership contract that should not be charged state sales tax.",
        "question": "How do you configure a contract as Tax Exempt in Redpoint?",
        "options": [
            {
                "text": "In the contract editor (in cart or existing contract), click 'Set Custom Dues', set 'All Units to Tax Exempt', accept changes, and click OK.",
                "isCorrect": True,
                "explanation": "Setting All Units to Tax Exempt under Set Custom Dues exempts all membership dues from sales tax.",
            },
            {
                "text": "Delete all tax categories from the Facility Revenue Account list.",
                "isCorrect": False,
                "explanation": "Modifying master revenue accounts disrupts tax reporting across the entire business.",
            },
            {
                "text": "Tender the contract as an open invoice and instruct accounting to waive the tax later.",
                "isCorrect": False,
                "explanation": "Tax exempt status must be set on the contract directly to ensure future recurring billing runs without tax.",
            },
        ],
    },
]

POOLS["front-desk-void-a-payment"] = [
    {
        "id": "fd-void-1",
        "scenario": "Staff mistakenly charged the wrong credit card on an open transaction and needs to void the payment before nightly settlement.",
        "question": "What status must a payment have to be directly voided in Redpoint, and what permission is required?",
        "options": [
            {
                "text": "The payment must have an Open status, and staff must possess the 'Void Invoice and Payments' permission.",
                "isCorrect": True,
                "explanation": "Only payments in Open status can be voided, protected by the 'Void Invoice and Payments' permission.",
            },
            {
                "text": "The payment must have a Settled status, and any front desk cashier can execute the void without permissions.",
                "isCorrect": False,
                "explanation": "Settled payments cannot be voided; they must be refunded.",
            },
            {
                "text": "The payment must be attached to an archived contract from a previous fiscal year.",
                "isCorrect": False,
                "explanation": "Voiding is designed for immediate corrections of open or unsettled transactions.",
            },
        ],
    },
    {
        "id": "fd-void-2",
        "scenario": "A payment has related invoices and its status is Received. Staff voids the associated invoice on the customer record.",
        "question": "What prompt does Redpoint present when voiding an invoice with a received payment?",
        "options": [
            {
                "text": "A prompt asks if you want to void both the invoice and payment; if you decline voiding the payment, it remains on account as Open.",
                "isCorrect": True,
                "explanation": "Voiding the invoice triggers a prompt to void both or leave the payment unapplied with Open status.",
            },
            {
                "text": "Redpoint automatically voids all historical customer transactions from the previous month.",
                "isCorrect": False,
                "explanation": "Only the selected invoice and its linked payment are affected.",
            },
            {
                "text": "The customer record is locked and marked as inactive until overnight batch processing.",
                "isCorrect": False,
                "explanation": "Customer records remain active and usable after voiding transactions.",
            },
        ],
    },
]

print("Category 1 loaded.")

# ==========================================
# 2. CUSTOMER PROFILES & ACCOUNTS (14 modules)
# ==========================================

POOLS["customers-adding-stored-payment-methods"] = [
    {
        "id": "cust-pay-1",
        "scenario": "A member at the desk wants to add a new backup credit card to their account for retail purchases and dues.",
        "question": "How does staff add a stored payment method to the customer's record?",
        "options": [
            {
                "text": "Navigate to Customer Record > Payment Methods, click Add, and enter the card details or swipe on the paired terminal.",
                "isCorrect": True,
                "explanation": "Adding payment methods directly to the customer record stores the card securely for future charges.",
            },
            {
                "text": "Write down the customer's 16-digit card number and security code on a notepad at the register.",
                "isCorrect": False,
                "explanation": "Writing down card data violates PCI-DSS security compliance.",
            },
            {
                "text": "Ask the customer to email photos of their credit card to the gym info email.",
                "isCorrect": False,
                "explanation": "Never transmit unencrypted card credentials over email.",
            },
        ],
    },
    {
        "id": "cust-pay-2",
        "scenario": "A customer with an active recurring monthly membership attempts to delete their only stored credit card in the member portal.",
        "question": "What does Redpoint do when a member tries to delete their sole payment method on an active recurring plan?",
        "options": [
            {
                "text": "The system prevents deletion because an active recurring contract requires at least one payment method on file.",
                "isCorrect": True,
                "explanation": "Recurring contracts must maintain an active payment source to prevent billing lapses.",
            },
            {
                "text": "The system automatically deletes the member's waiver and cancels their profile.",
                "isCorrect": False,
                "explanation": "Waivers remain securely on file regardless of billing method updates.",
            },
            {
                "text": "The system charges an immediate administrative penalty fee to their account.",
                "isCorrect": False,
                "explanation": "The portal simply disallows removing the last card until a replacement is added.",
            },
        ],
    },
]

POOLS["customers-alter-contract-plan"] = [
    {
        "id": "cust-alter-1",
        "scenario": "An existing member wants to upgrade their Individual Membership to an All-Access Couple plan starting today.",
        "question": "Which Redpoint action properly upgrades the contract while calculating the prorated difference?",
        "options": [
            {
                "text": "Open the Customer Record > Contracts tab, select 'Alter Contract Plan', choose the new plan, and confirm prorating.",
                "isCorrect": True,
                "explanation": "Altering the contract plan upgrades the membership seamlessly without losing historical records.",
            },
            {
                "text": "Terminate the existing contract immediately and manually create a brand new draft contract in the cart.",
                "isCorrect": False,
                "explanation": "Terminating artificially skews retention metrics and requires re-entering contract details.",
            },
            {
                "text": "Manually edit the member's monthly invoice amount without changing the contract tier.",
                "isCorrect": False,
                "explanation": "Changing invoice lines does not grant the permissions or benefits of the new membership tier.",
            },
        ],
    },
    {
        "id": "cust-alter-2",
        "scenario": "A staff member is altering a contract plan and needs to verify when the updated billing rate will take effect.",
        "question": "What does Redpoint do with recurring dues when a plan alteration is confirmed mid-cycle?",
        "options": [
            {
                "text": "It computes a prorated adjustment for the remainder of the current cycle and sets future recurring billing to the new rate.",
                "isCorrect": True,
                "explanation": "Proration handles the mid-cycle transition cleanly for both the gym and the member.",
            },
            {
                "text": "It immediately refunds all payments made over the past 12 months.",
                "isCorrect": False,
                "explanation": "Past settled cycles are not refunded when upgrading a plan.",
            },
            {
                "text": "It pauses all access until the 1st of the next calendar year.",
                "isCorrect": False,
                "explanation": "Plan alterations take effect immediately or on the chosen scheduled date.",
            },
        ],
    },
]

POOLS["customers-change-contract-holder-and-move-payment-method"] = [
    {
        "id": "cust-holder-1",
        "scenario": "A parent requests to transfer primary billing responsibility for a youth climbing membership to their co-parent.",
        "question": "What prerequisite must be met before assigning the contract to the new holder?",
        "options": [
            {
                "text": "The new contract holder must have an existing customer record in Redpoint and an authorized payment method on file.",
                "isCorrect": True,
                "explanation": "The new holder must be a registered customer with valid payment details to accept future dues.",
            },
            {
                "text": "The child's membership must be terminated and repurchased at retail price.",
                "isCorrect": False,
                "explanation": "Changing contract holders preserves the active contract without requiring termination.",
            },
            {
                "text": "Staff must obtain written authorization from the merchant processing provider.",
                "isCorrect": False,
                "explanation": "Staff can execute the transfer directly within the customer contract settings.",
            },
        ],
    },
    {
        "id": "cust-holder-2",
        "scenario": "After changing the contract holder on a recurring membership, what happens to future recurring dues?",
        "question": "Which payment method will be charged on the next scheduled billing date?",
        "options": [
            {
                "text": "Future recurring charges will bill to the newly assigned contract holder's designated default payment method.",
                "isCorrect": True,
                "explanation": "The contract reassigns automated billing to the new holder's account.",
            },
            {
                "text": "The previous contract holder will continue to be charged indefinitely.",
                "isCorrect": False,
                "explanation": "The transfer removes billing liability from the old holder.",
            },
            {
                "text": "All future dues are permanently cancelled.",
                "isCorrect": False,
                "explanation": "The contract remains active with the new holder responsible for payments.",
            },
        ],
    },
]

POOLS["customers-customer-portal-status-changes-for-recurring-billed-contracts"] = [
    {
        "id": "cust-port-stat-1",
        "scenario": "A customer on a family membership wants to freeze their teenage son's pass for the soccer season using the online portal.",
        "question": "Who is authorized to submit status changes like freezes and terminations through the customer portal?",
        "options": [
            {
                "text": "Only the designated Contract Holder can make status changes for enrollments on the contract.",
                "isCorrect": True,
                "explanation": "The contract holder manages billing and enrollment statuses for everyone on their contract.",
            },
            {
                "text": "Any enrolled minor can freeze or cancel the family contract at any time.",
                "isCorrect": False,
                "explanation": "Sub-enrollees are directed to contact their contract holder.",
            },
            {
                "text": "Portal status changes can only be performed by calling the credit card processor.",
                "isCorrect": False,
                "explanation": "Contract holders submit self-service changes directly in the member portal.",
            },
        ],
    },
    {
        "id": "cust-port-stat-2",
        "scenario": "A member who previously froze their membership submits a 'Thaw' request online before arriving at the gym.",
        "question": "When does the membership become active again, and how are dues calculated?",
        "options": [
            {
                "text": "The membership activates immediately, prorated dues are billed to the card on file, and a receipt is displayed.",
                "isCorrect": True,
                "explanation": "Thaw restores access immediately and bills the prorated cycle balance.",
            },
            {
                "text": "The member must wait 30 days before they can enter the facility.",
                "isCorrect": False,
                "explanation": "Thawing grants instant facility access.",
            },
            {
                "text": "The system terminates the contract permanently.",
                "isCorrect": False,
                "explanation": "Thawing restores an active status rather than terminating.",
            },
        ],
    },
]

POOLS["customers-duplicate-accounts"] = [
    {
        "id": "cust-dup-1",
        "scenario": "Staff notices two accounts for 'Jane Smith': one with a phone number and past day passes, and another newly created on a tablet with her email.",
        "question": "What is the correct protocol in Redpoint to resolve the duplicate accounts?",
        "options": [
            {
                "text": "Use the Merge Records tool to merge the secondary account into the primary account, consolidating all waivers and passes.",
                "isCorrect": True,
                "explanation": "Merging accounts consolidates pass history, waivers, and contact information into one primary record.",
            },
            {
                "text": "Leave both accounts active and guess which one to select during each check-in.",
                "isCorrect": False,
                "explanation": "Leaving duplicates causes split billing, waiver confusion, and reporting errors.",
            },
            {
                "text": "Manually inactivate both accounts and make the customer start a brand new profile.",
                "isCorrect": False,
                "explanation": "Duplicate resolution is standard customer service, not cause for discarding history.",
            },
        ],
    },
    {
        "id": "cust-dup-2",
        "scenario": "When merging two duplicate customer records, which record should be selected as the 'Primary' (surviving) record?",
        "question": "What best practice ensures smooth account history retention?",
        "options": [
            {
                "text": "Select the record with the most complete historical billing, active contracts, and verified waiver attachment.",
                "isCorrect": True,
                "explanation": "Designating the account with active contracts and waivers as primary ensures continuous access.",
            },
            {
                "text": "Always select the newest record created in the last 5 minutes, regardless of whether it has contracts.",
                "isCorrect": False,
                "explanation": "Selecting an empty record can complicate active contract mappings.",
            },
            {
                "text": "Delete the oldest record first, as newer records always take precedence in reports.",
                "isCorrect": False,
                "explanation": "The primary account is the surviving entity that preserves master settings.",
            },
        ],
    },
]

POOLS["customers-friends-and-family"] = [
    {
        "id": "cust-ff-1",
        "scenario": "Two climbing partners want to link their accounts as Friends & Family so one can book spots for both in weekend clinics.",
        "question": "What information must one user provide to the other to establish the link?",
        "options": [
            {
                "text": "Their unique Customer ID code, found on their portal profile or provided by front desk staff.",
                "isCorrect": True,
                "explanation": "Customer IDs allow members to locate and connect their accounts securely.",
            },
            {
                "text": "Their credit card CVV and billing zip code.",
                "isCorrect": False,
                "explanation": "Financial credentials are never shared or required for Friends & Family linking.",
            },
            {
                "text": "Their verified physical membership keycard barcode number.",
                "isCorrect": False,
                "explanation": "Simple portal Customer IDs establish Friends & Family connections.",
            },
        ],
    },
    {
        "id": "cust-ff-2",
        "scenario": "Member A adds Member B to their Friends & Family list. Can Member B automatically book on Member A's behalf?",
        "question": "How does the Friends & Family connection authorization work in Redpoint?",
        "options": [
            {
                "text": "Linking is one-way by default: Member B must also add Member A to grant reciprocal booking access.",
                "isCorrect": True,
                "explanation": "Both parties must connect to grant mutual booking permissions.",
            },
            {
                "text": "Yes, linking automatically creates a shared family billing ledger for both accounts.",
                "isCorrect": False,
                "explanation": "Connections are one-way and do not expose financial billing data or combine ledgers.",
            },
            {
                "text": "Friends & Family connections expire every 24 hours automatically.",
                "isCorrect": False,
                "explanation": "Connections persist until removed by either party.",
            },
        ],
    },
]

POOLS["customers-what-if-two-staff-attempt-to-make-changes-on-a-custome-record-at-the-same-time"] = [
    {
        "id": "cust-simul-1",
        "scenario": "Two front desk staff members have Jane Doe's customer record open simultaneously on different computers. Staff A updates her phone number and clicks save first.",
        "question": "What happens when Staff B clicks save on their screen a few seconds later?",
        "options": [
            {
                "text": "The first staff member to save changes 'wins'; Staff B will see an error message informing them their changes were not saved.",
                "isCorrect": True,
                "explanation": "Redpoint enforces concurrency control: the first save commits, and subsequent saves from outdated views receive an error.",
            },
            {
                "text": "Staff B's changes silently overwrite Staff A's changes without notification.",
                "isCorrect": False,
                "explanation": "Silent overwriting is prevented to protect record integrity.",
            },
            {
                "text": "Redpoint automatically creates a duplicate customer record with the second set of details.",
                "isCorrect": False,
                "explanation": "Redpoint presents an error message rather than duplicating the record.",
            },
        ],
    },
    {
        "id": "cust-simul-2",
        "scenario": "Staff B receives an error notification that their customer record changes could not be saved because another user edited the record.",
        "question": "What is the proper procedure for Staff B to ensure their updates are safely applied?",
        "options": [
            {
                "text": "Refresh or reopen the customer record to view the current saved data, then apply and save the intended edits.",
                "isCorrect": True,
                "explanation": "Reloading loads the latest committed record state, allowing staff to re-apply their edits safely.",
            },
            {
                "text": "Reboot the front desk computer terminal immediately.",
                "isCorrect": False,
                "explanation": "Rebooting hardware is unnecessary for a software edit conflict.",
            },
            {
                "text": "Delete the customer's active contract to force the record into an unlocked state.",
                "isCorrect": False,
                "explanation": "Contracts should never be deleted to resolve profile edit concurrency warnings.",
            },
        ],
    },
]

POOLS["customers-online-profiles"] = [
    {
        "id": "cust-prof-1",
        "scenario": "A customer arrives at the gym for the first time and needs to access their online profile on their mobile phone.",
        "question": "How does the customer authenticate without having to create or remember a password?",
        "options": [
            {
                "text": "They enter their phone number or email address and submit a one-time verification code sent via SMS or email.",
                "isCorrect": True,
                "explanation": "Redpoint uses passwordless verification codes for fast, secure member login.",
            },
            {
                "text": "They must type in a 16-character alphanumeric password provided by gym management.",
                "isCorrect": False,
                "explanation": "Redpoint's customer experience does not rely on static passwords.",
            },
            {
                "text": "They must answer security questions configured during initial sign-up.",
                "isCorrect": False,
                "explanation": "Authentication is completed via digital phone/email OTP.",
            },
        ],
    },
    {
        "id": "cust-prof-2",
        "scenario": "A long-time member who signed up in person has never accessed the online portal. Staff wants to help them activate self-service.",
        "question": "Which action in Redpoint sends the customer a direct setup link?",
        "options": [
            {
                "text": "Click the 'Send Profile Invitation Link' button on their Customer Record Summary page.",
                "isCorrect": True,
                "explanation": "Sending an invitation link delivers a direct portal onboarding email to the customer.",
            },
            {
                "text": "Ask the member to submit a formal helpdesk ticket online.",
                "isCorrect": False,
                "explanation": "Gym staff can invite customers directly with one click from their profile.",
            },
            {
                "text": "Create a temporary secondary email address on their profile.",
                "isCorrect": False,
                "explanation": "Altering valid contact details causes communication failures.",
            },
        ],
    },
]

POOLS["customers-purge-a-customer-record-from-your-database"] = [
    {
        "id": "cust-purge-1",
        "scenario": "Management needs to permanently purge a former customer's record from Redpoint for privacy compliance.",
        "question": "What prerequisite steps must be taken on the customer record before selecting 'Purge Customer' from the More menu?",
        "options": [
            {
                "text": "Terminate any active contracts, edit the record, toggle Active to Inactive, and click OK to save.",
                "isCorrect": True,
                "explanation": "Active contracts must be terminated and the record toggled to Inactive before the 3-dot More menu allows Purge Customer.",
            },
            {
                "text": "Refund all historical transactions and delete the customer's home facility.",
                "isCorrect": False,
                "explanation": "Historical transactions remain on record; only active contracts must be terminated.",
            },
            {
                "text": "Delete all historical transactions and invoices before selecting the action.",
                "isCorrect": False,
                "explanation": "Historical transactions remain on record; only active contracts must be terminated and the record marked Inactive.",
            },
        ],
    },
    {
        "id": "cust-purge-2",
        "scenario": "After purging a customer record, staff reviews what personal data remains in the system.",
        "question": "What happens to the customer's name on past invoices, and how is personal data on PDF attachments removed?",
        "options": [
            {
                "text": "The name changes to 'Purged Customer' everywhere; PDF attachments must be manually deleted from the Attachments tab.",
                "isCorrect": True,
                "explanation": "The purge replaces identifying profile info with 'Purged Customer', but uploaded PDFs (waivers/contracts) must be manually deleted if required.",
            },
            {
                "text": "All PDF attachments and signed waivers are automatically wiped and erased from storage.",
                "isCorrect": False,
                "explanation": "PDF attachments must be manually deleted from the Attachments tab if personal data must be removed completely.",
            },
            {
                "text": "Purging can be undone within 30 days by restoring from the Audit Log.",
                "isCorrect": False,
                "explanation": "Purging is permanent with NO UNDO.",
            },
        ],
    },
]

POOLS["customers-transfer-records"] = [
    {
        "id": "cust-trans-rec-1",
        "scenario": "Due to a past system migration, a customer has two separate profiles that were not automatically flagged as duplicates by Redpoint.",
        "question": "How should staff initiate a manual record transfer between the two profiles?",
        "options": [
            {
                "text": "Open the customer record that will become INACTIVE, click More > 'Transfer Records', and search for the target active account.",
                "isCorrect": True,
                "explanation": "Initiating Transfer Records from the account to be inactivated merges its sidebar records into the selected destination account.",
            },
            {
                "text": "Open the active account, click 'Import Customer', and enter the duplicate account's credit card number.",
                "isCorrect": False,
                "explanation": "Transfer Records is initiated from the record to be retired via the More menu.",
            },
            {
                "text": "Delete the older profile immediately from the database to clear the duplicate.",
                "isCorrect": False,
                "explanation": "Deleting directly destroys valuable historical ledger and waiver data.",
            },
        ],
    },
    {
        "id": "cust-trans-rec-2",
        "scenario": "Staff completes a Transfer Records action from an unflagged duplicate account into a primary account.",
        "question": "What information is transferred automatically, and what customer data must be manually verified and updated?",
        "options": [
            {
                "text": "Sidebar items (contracts, invoices, tickets, check-ins) transfer automatically, but Edit window fields (barcode, belay, waiver attributes) must be updated manually.",
                "isCorrect": True,
                "explanation": "Transferred records move historical sidebar items, but custom attributes and demographic fields do not automatically overwrite the surviving account.",
            },
            {
                "text": "All demographic fields and custom attributes overwrite the primary account automatically.",
                "isCorrect": False,
                "explanation": "Edit window fields are not automatically merged and must be reviewed manually.",
            },
            {
                "text": "Only unpaid invoices transfer; active contracts remain locked on the inactive account.",
                "isCorrect": False,
                "explanation": "All contracts, invoices, and notes transfer to the destination account.",
            },
        ],
    },
]

POOLS["customers-transfer-delete-attach-and-detach-profiles"] = [
    {
        "id": "cust-trans-1",
        "scenario": "A parent accidentally created an online login using their own email, but attached it to their teenage daughter's customer record.",
        "question": "Which action corrects this error without deleting the daughter's climbing history and waiver?",
        "options": [
            {
                "text": "Detach the online profile from the daughter's record and transfer or reattach it to the parent's correct customer record.",
                "isCorrect": True,
                "explanation": "Detaching and transferring profiles unlinks login credentials without destroying operational records.",
            },
            {
                "text": "Create a duplicate profile and manually copy the email address.",
                "isCorrect": False,
                "explanation": "Detaching and reattaching resolves login credentials cleanly without creating duplicate records.",
            },
            {
                "text": "Change the parent's email address to match the child's profile.",
                "isCorrect": False,
                "explanation": "Profile attachments are easily managed by front desk staff via detach and attach.",
            },
        ],
    },
    {
        "id": "cust-trans-2",
        "scenario": "What is the critical difference in Redpoint between 'Detaching an Online Profile' and 'Deleting a Customer Record'?",
        "question": "How do these two actions affect system data?",
        "options": [
            {
                "text": "Detaching only removes web login credentials; deleting permanently erases the customer record and historical ledger.",
                "isCorrect": True,
                "explanation": "Detaching is a login credential separation, while deleting is destructive to customer history.",
            },
            {
                "text": "Detaching requires manager PIN approval; deleting can be done by any cashier.",
                "isCorrect": False,
                "explanation": "Both actions have distinct operational and legal impacts on customer records.",
            },
            {
                "text": "Detaching archives the customer record for 90 days; deleting removes only the email address.",
                "isCorrect": False,
                "explanation": "Detaching separates the online login credentials from the internal profile, whereas deleting is a permanent destructive action on the customer record.",
            },
        ],
    },
]

POOLS["customers-transfer-stored-payment-method-to-another-customer"] = [
    {
        "id": "cust-trans-pay-1",
        "scenario": "A customer requests to move their stored credit card on file to a family member's customer profile.",
        "question": "Where is this initiated in Redpoint, and what permission is required?",
        "options": [
            {
                "text": "On Customer > Payment Methods tab, click the caret next to Edit, select 'Transfer to Customer' (requires 'Transfer customer stored payment method' permission).",
                "isCorrect": True,
                "explanation": "The caret next to Edit contains the 'Transfer to Customer' option, guarded by the dedicated transfer permission.",
            },
            {
                "text": "In the active POS Cart, click 'Transfer Tender' from the payment options dropdown menu.",
                "isCorrect": False,
                "explanation": "Payment method transfers are performed on the customer's Payment Methods tab, not inside the active cart.",
            },
            {
                "text": "In Manage > Facility Settings > Payment Sources > Reassign Merchant.",
                "isCorrect": False,
                "explanation": "Payment Sources configures global gateways, not individual customer cards.",
            },
        ],
    },
    {
        "id": "cust-trans-pay-2",
        "scenario": "A front desk supervisor needs to verify when a stored payment method was transferred between two customer records.",
        "question": "Where in Redpoint is this transaction audited, and under what action?",
        "options": [
            {
                "text": "In View > Audit Log under the action 'Update Payment Method', with the details showing the name change.",
                "isCorrect": True,
                "explanation": "Moving a stored payment method is logged in the Audit Log as an Update Payment Method event.",
            },
            {
                "text": "In the daily register closeout report under Cash Drawer Variances.",
                "isCorrect": False,
                "explanation": "Payment method transfers do not affect register cash drawer totals.",
            },
            {
                "text": "In the customer's check-in history tab as a badge update.",
                "isCorrect": False,
                "explanation": "Payment method updates are audited in the global system Audit Log.",
            },
        ],
    },
]

POOLS["customers-unable-to-merge-duplicate-or-transfer-records"] = [
    {
        "id": "cust-merge-err-1",
        "scenario": "Staff attempts to merge two duplicate customer profiles and encounters the error: 'Operation Not Permitted: This action would create duplicate value for one or more fields.'",
        "question": "What is the typical underlying cause of this error in Redpoint?",
        "options": [
            {
                "text": "Both customer records are currently assigned to the same contract (as contract holder and/or enrollee).",
                "isCorrect": True,
                "explanation": "When both records exist on the same contract, merging would create duplicate contract roles, which Redpoint blocks.",
            },
            {
                "text": "The customer's email domain is from an unverified third-party mail provider.",
                "isCorrect": False,
                "explanation": "Email provider domains do not trigger database merge constraint errors.",
            },
            {
                "text": "The customer's email address contains special punctuation characters.",
                "isCorrect": False,
                "explanation": "The error specifically indicates duplicate values across contract enrollments or barcodes.",
            },
        ],
    },
    {
        "id": "cust-merge-err-2",
        "scenario": "Both duplicate records are found on the same membership contract. Staff needs to resolve this before merging.",
        "question": "What is the correct procedure, and why must staff NOT void the entire contract?",
        "options": [
            {
                "text": "Void or remove the duplicate enrollee from the contract; do not void the contract because voided contracts cannot be edited.",
                "isCorrect": True,
                "explanation": "Voiding only the specific enrollment cleans up the duplicate role, while voiding the whole contract permanently locks it from edits.",
            },
            {
                "text": "Void the entire contract immediately to automatically merge the accounts.",
                "isCorrect": False,
                "explanation": "Voiding the contract permanently locks it and prevents further edits or merges.",
            },
            {
                "text": "Delete both customer profiles and re-enter all historical transactions.",
                "isCorrect": False,
                "explanation": "Profiles should never be deleted when removing a duplicate enrollee solves the issue.",
            },
        ],
    },
]

POOLS["customers-write-off-process"] = [
    {
        "id": "cust-wo-1",
        "scenario": "A former member has an unpaid balance of $60 and has moved away. Management authorizes writing off the account balance.",
        "question": "How is the write-off initiated, and what is required in Organization & Facility Settings?",
        "options": [
            {
                "text": "A write-off product must be configured in Facility Settings > General; on Customer > Invoices tab, click 'Write Off' to offset the balance.",
                "isCorrect": True,
                "explanation": "The Write Off button uses the configured write-off product to create an offsetting credit invoice that zeroes out the balance.",
            },
            {
                "text": "Staff manually discounts the member's original invoices to $0.00 from POS History.",
                "isCorrect": False,
                "explanation": "Original invoices are not discounted; a credit invoice is created to offset the balance.",
            },
            {
                "text": "Staff tenders an unrecorded cash refund from the register till.",
                "isCorrect": False,
                "explanation": "Writing off an unpaid balance is an accounting credit procedure, not a cash drawer payout.",
            },
        ],
    },
    {
        "id": "cust-wo-2",
        "scenario": "Staff uses the write-off product at POS to offset part of a specific invoice, but the customer has multiple older unpaid invoices.",
        "question": "Which open invoice does Redpoint apply the write-off credit to by default, and how can staff reassign it?",
        "options": [
            {
                "text": "It applies to the OLDEST open invoices first; go to Customer > Invoices tab, expand the credit invoice, and use 'Apply Payments' to reassign.",
                "isCorrect": True,
                "explanation": "Credits automatically apply to the oldest open invoices first, but can be manually reassigned via Apply Payments.",
            },
            {
                "text": "It always applies exclusively to the newest invoice and cannot be reassigned.",
                "isCorrect": False,
                "explanation": "Credits default to oldest invoices, and staff can reassign them on the customer record.",
            },
            {
                "text": "It creates an unallocated credit that remains floating until the end of the fiscal year.",
                "isCorrect": False,
                "explanation": "Credits immediately apply to open invoices in chronological order.",
            },
        ],
    },
]

print("Category 2 loaded.")

# ==========================================
# 3. CONTRACTS & MEMBERSHIPS (6 modules)
# ==========================================

POOLS["contracts-back-date-status-change-and-issue-a-full-or-partial-credit-or-refund"] = [
    {
        "id": "cont-backdate-1",
        "scenario": "A member broke their arm 3 weeks ago but forgot to freeze their contract until today. Management approves backdating their freeze and refunding the unused dues.",
        "question": "What is the correct procedure in Redpoint to execute this backdated adjustment?",
        "options": [
            {
                "text": "Apply the Manual Status freeze to the contract, click 'Return Invoice' on the dues invoice, select 'Refund through POS Cart', and issue refund/credit.",
                "isCorrect": True,
                "explanation": "Applying the backdated status change and using 'Return Invoice > Refund through POS Cart' allows adjusting the credit invoice properly.",
            },
            {
                "text": "Terminate the membership today and ring up a negative retail merchandise item in the cart.",
                "isCorrect": False,
                "explanation": "Terminating dissolves the agreement and negative merchandise lines corrupt retail accounting.",
            },
            {
                "text": "Void all transactions from the customer's history for the current year.",
                "isCorrect": False,
                "explanation": "Historical transactions must remain intact; only the affected dues invoice is returned.",
            },
        ],
    },
    {
        "id": "cont-backdate-2",
        "scenario": "When backdating a freeze and refunding dues through the POS Cart, the gym charges a $10 freeze maintenance fee for the period.",
        "question": "How should staff account for this fee in the POS Cart during the return invoice workflow?",
        "options": [
            {
                "text": "Add the freeze product to the cart with appropriate price and quantity to deduct from the refund/credit total.",
                "isCorrect": True,
                "explanation": "Adding the freeze product to the return cart offsets the dues credit so the net refund matches the policy.",
            },
            {
                "text": "Ask the member to hand over $10 physical cash before issuing the refund.",
                "isCorrect": False,
                "explanation": "Adding the freeze product into the return cart deducts the fee automatically from the credit total.",
            },
            {
                "text": "Manual freeze fees cannot be charged during backdated returns.",
                "isCorrect": False,
                "explanation": "The freeze product can be added directly to the refund cart with manual pricing.",
            },
        ],
    },
]

POOLS["contracts-modify-billing-cycle-day-for-a-contract-with-rolling-contract-billing"] = [
    {
        "id": "cont-bill-cycle-1",
        "scenario": "A member on a weekly rolling contract currently billed on Monday (8/4) requests to move their billing day to Thursday (8/7).",
        "question": "What calculation must staff complete to ensure continuous membership coverage without unbilled days?",
        "options": [
            {
                "text": "Calculate their per-day rate (weekly rate / 7) and charge for the 3 skipped days (8/4, 8/5, 8/6) leading up to the new bill date.",
                "isCorrect": True,
                "explanation": "Charging the 3-day prorate ensures continuous coverage before regular billing resumes on Thursday.",
            },
            {
                "text": "Charge the full monthly dues twice to cover administrative processing.",
                "isCorrect": False,
                "explanation": "Double-billing is inaccurate and unauthorized.",
            },
            {
                "text": "Tell the customer that rolling billing dates can never be modified under any circumstances.",
                "isCorrect": False,
                "explanation": "Rolling billing dates are easily modified using the 'Modify Billing Cycle' option.",
            },
        ],
    },
    {
        "id": "cont-bill-cycle-2",
        "scenario": "Staff opens a customer contract to change their billing cycle day.",
        "question": "Where in the contract interface is this option located?",
        "options": [
            {
                "text": "Expand the Contract row > click the 3-dot action menu > select 'Modify Billing Cycle'.",
                "isCorrect": True,
                "explanation": "The 3-dot action menu on the active contract provides direct access to billing cycle controls.",
            },
            {
                "text": "In the hardware peripheral settings menu under Cash Drawers.",
                "isCorrect": False,
                "explanation": "Hardware settings govern printers and physical terminals, not customer billing schedules.",
            },
            {
                "text": "In the gym public storefront banner settings.",
                "isCorrect": False,
                "explanation": "Storefront banners do not alter individual contract billing parameters.",
            },
        ],
    },
]

POOLS["contracts-refund-1-of-2-enrollments-on-a-day-pass-contract"] = [
    {
        "id": "cont-ref-part-1",
        "scenario": "A customer bought a 2-person Day Pass contract for $50 ($25 each), but their friend could not make it. The first person climbed as planned.",
        "question": "How should staff process the refund for the absent guest without impacting the active climber?",
        "options": [
            {
                "text": "Open the contract, locate the specific absent guest enrollment, cancel only that individual enrollment, and refund $25.",
                "isCorrect": True,
                "explanation": "Cancelling only the individual enrollment preserves the active guest's pass while refunding the unused ticket.",
            },
            {
                "text": "Cancel the entire contract, void the active check-in, and ask the active climber to pay again.",
                "isCorrect": False,
                "explanation": "Cancelling the entire contract revokes both climbers' access unnecessarily.",
            },
            {
                "text": "Refuse the refund and issue an unrecorded miscellaneous cash payout from the drawer.",
                "isCorrect": False,
                "explanation": "Unrecorded cash payouts create drawer shortages and violate financial SOPs.",
            },
        ],
    },
    {
        "id": "cont-ref-part-2",
        "scenario": "When refunding an individual enrollment on a multi-person contract, what options can staff offer the customer for receiving their funds?",
        "question": "Which refund destinations are supported in Redpoint?",
        "options": [
            {
                "text": "Staff can refund directly to the original credit card used or place the funds as account credit for future gym visits.",
                "isCorrect": True,
                "explanation": "Both card refunds and account credits are standard options depending on customer preference.",
            },
            {
                "text": "Refunds can only be applied to future merchandise gift cards.",
                "isCorrect": False,
                "explanation": "Redpoint directly supports refunding to the original card or storing account credit.",
            },
            {
                "text": "Refunds must be requested via an administrative support ticket rather than at POS.",
                "isCorrect": False,
                "explanation": "Point of sale refunds can be processed immediately in real time by authorized staff.",
            },
        ],
    },
]

POOLS["contracts-preview-dues-button-on-recurring-contract"] = [
    {
        "id": "cont-preview-1",
        "scenario": "A customer asks front desk staff for the exact total amount they will be billed next month, including all applicable taxes and fees.",
        "question": "What information does the 'Preview Dues' button provide on a recurring membership contract?",
        "options": [
            {
                "text": "It displays a complete breakdown of base dues, taxes, and fees for the active membership.",
                "isCorrect": True,
                "explanation": "The Preview Dues button opens a full itemized breakdown of monthly charges including tax and fees.",
            },
            {
                "text": "It triggers an immediate test authorization charge on the customer's card.",
                "isCorrect": False,
                "explanation": "Preview Dues is an informational view that does not process real-time charges.",
            },
            {
                "text": "It permanently fixes the contract dues for the next 10 years without tax.",
                "isCorrect": False,
                "explanation": "Preview Dues calculates current expected charges without locking terms.",
            },
        ],
    },
    {
        "id": "cont-preview-2",
        "scenario": "A member has a scheduled freeze configured to begin next month. Staff clicks the 'Preview Dues' button on their contract today.",
        "question": "Does the Preview Dues calculation reflect upcoming scheduled status changes?",
        "options": [
            {
                "text": "No, it does not take into account upcoming status changes and only shows what total monthly dues are for the active membership.",
                "isCorrect": True,
                "explanation": "Preview Dues strictly calculates current active monthly rates, ignoring future scheduled status changes.",
            },
            {
                "text": "Yes, it always prioritizes future scheduled freezes over active rates.",
                "isCorrect": False,
                "explanation": "Preview Dues does not factor in future status modifications.",
            },
            {
                "text": "Clicking Preview Dues automatically cancels any pending status changes.",
                "isCorrect": False,
                "explanation": "Preview Dues is read-only and does not alter contract statuses.",
            },
        ],
    },
]

POOLS["contracts-return-a-guest-pass-or-share-a-punch"] = [
    {
        "id": "cont-ret-pass-1",
        "scenario": "A front desk cashier accidentally marked a member's complimentary monthly guest pass as used when checking in an adult day pass.",
        "question": "How does staff restore the deducted guest pass back to the member's account?",
        "options": [
            {
                "text": "Open the member's Contract > Guest Pass / Punch history, locate the erroneous redemption, and click 'Return Guest Pass'.",
                "isCorrect": True,
                "explanation": "Returning the guest pass restores the deduction and increments the member's remaining balance.",
            },
            {
                "text": "Terminate the membership and sell them a brand new contract with fresh guest passes.",
                "isCorrect": False,
                "explanation": "Contract termination is destructive and unnecessary for simple pass adjustments.",
            },
            {
                "text": "Issue a manual retail discount on their next day pass purchase.",
                "isCorrect": False,
                "explanation": "Returning the pass in contract history accurately restores the balance on record.",
            },
        ],
    },
    {
        "id": "cont-ret-pass-2",
        "scenario": "A 10-punch pass holder shares a punch with a visiting partner. Later, the partner decides to purchase their own prepaid membership instead.",
        "question": "What happens to the punch pass balance when staff returns the shared punch?",
        "options": [
            {
                "text": "The returned punch is immediately credited back to the punch pass, increasing the remaining punch count by 1.",
                "isCorrect": True,
                "explanation": "Returning the shared punch restores the original punch card balance accurately.",
            },
            {
                "text": "The entire punch pass is permanently invalidated.",
                "isCorrect": False,
                "explanation": "Returning a single punch does not invalidate remaining punches on the card.",
            },
            {
                "text": "The punch is converted to an unallocated store credit balance.",
                "isCorrect": False,
                "explanation": "Punches return strictly to the original purchasing customer's punch count.",
            },
        ],
    },
]

POOLS["contracts-attachments-pending-validation"] = [
    {
        "id": "cont-attach-1",
        "scenario": "The front desk alert indicator flags 'Attachments Pending Validation' for a newly submitted student membership contract.",
        "question": "Why does a contract appear in the Attachments Pending Validation queue?",
        "options": [
            {
                "text": "The plan requires mandatory document verification (such as student ID proof or custom medical release) before final activation.",
                "isCorrect": True,
                "explanation": "Pending attachments ensure gym staff verify eligibility documents uploaded during signup.",
            },
            {
                "text": "The customer's billing card on file failed its monthly authorization.",
                "isCorrect": False,
                "explanation": "Declined billing cards appear in failed payment reports, not document validation queues.",
            },
            {
                "text": "The contract was created offline without an active internet connection.",
                "isCorrect": False,
                "explanation": "Pending attachments represent document verification requirements.",
            },
        ],
    },
    {
        "id": "cont-attach-2",
        "scenario": "Staff inspects an uploaded document in the pending validation queue and verifies the student ID is valid and unexpired.",
        "question": "What step completes the review process in Redpoint?",
        "options": [
            {
                "text": "Click 'Validate Attachment' on the document review card to approve the file and clear the alert.",
                "isCorrect": True,
                "explanation": "Approving the attachment clears the pending requirement and marks the contract fully validated.",
            },
            {
                "text": "Delete the customer's membership and email them to restart from scratch.",
                "isCorrect": False,
                "explanation": "Deleting the contract resets valid customer work unnecessarily.",
            },
            {
                "text": "Email the document to the member and mark the contract as pending.",
                "isCorrect": False,
                "explanation": "Validating the attachment directly in the software marks the contract approved.",
            },
        ],
    },
]

# ==========================================
# 4. CALENDAR & BOOKINGS (8 modules)
# ==========================================

POOLS["calendar-assigning-staff-to-plans"] = [
    {
        "id": "cal-staff-1",
        "scenario": "Management needs to configure which staff instructors lead scheduled classes across the weekly calendar.",
        "question": "At which three levels can staff assignments be configured in Redpoint, and how do overrides work?",
        "options": [
            {
                "text": "Plan Schedule level, Course level, and Session level; assignments at more specific levels override higher levels.",
                "isCorrect": True,
                "explanation": "Staff can be assigned on the Plan Schedule (all courses), Course (specific series), or individual Session (e.g., substitute), with lower levels overriding higher.",
            },
            {
                "text": "Staff can only be assigned globally in Facility Settings for all events.",
                "isCorrect": False,
                "explanation": "Assignments are configured hierarchically across schedules, courses, and individual sessions.",
            },
            {
                "text": "Staff assignments can only be managed through external payroll software.",
                "isCorrect": False,
                "explanation": "Redpoint natively supports staff instructor assignments directly on calendar items.",
            },
        ],
    },
    {
        "id": "cal-staff-2",
        "scenario": "A yoga instructor is sick, and another staff member is covering only tomorrow morning's class session.",
        "question": "Where should staff assign the substitute instructor without altering future weeks?",
        "options": [
            {
                "text": "Open the course on the calendar, go to the Sessions tab, click 'Edit Session', and assign the substitute in Staff Assignment.",
                "isCorrect": True,
                "explanation": "Editing the specific session overrides the default staffing only for that individual date and time.",
            },
            {
                "text": "Edit the master Plan in the Build menu and change the Default Staffing tab.",
                "isCorrect": False,
                "explanation": "Editing the plan default would change staffing for all current and future course series.",
            },
            {
                "text": "Cancel the course session and create a brand new plan schedule.",
                "isCorrect": False,
                "explanation": "Session-level staff assignment handles substitutes cleanly without recreating sessions.",
            },
        ],
    },
]

POOLS["calendar-cancelling-courses-and-sessions"] = [
    {
        "id": "cal-cancel-1",
        "scenario": "A weekend workshop is cancelled due to a snowstorm, and 5 participants have booked spots with active contracts.",
        "question": "What happens to the participants' booking contracts when the course is cancelled in Calendar?",
        "options": [
            {
                "text": "Cancelling a course does NOT cancel the booking contracts; staff must separately manage, reschedule, or cancel and refund contracts.",
                "isCorrect": True,
                "explanation": "Cancelling a course removes it from the schedule, but customer contracts remain active until handled individually.",
            },
            {
                "text": "Cancelling the course automatically refunds all customer credit cards and terminates their agreements.",
                "isCorrect": False,
                "explanation": "Redpoint intentionally leaves contracts intact so staff can choose whether to credit, reschedule, or refund.",
            },
            {
                "text": "All participant customer profiles are marked Inactive.",
                "isCorrect": False,
                "explanation": "Course cancellation does not alter customer profile statuses.",
            },
        ],
    },
    {
        "id": "cal-cancel-2",
        "scenario": "In a 4-week climbing clinic, the gym needs to cancel only Week 2 for routine maintenance, while keeping Weeks 1, 3, and 4 active.",
        "question": "How should staff cancel only that single session?",
        "options": [
            {
                "text": "Open Manage Course, navigate to the Sessions tab, select 'Edit Session' on the specific date, and toggle Cancel to ON.",
                "isCorrect": True,
                "explanation": "Editing the specific session allows toggling Cancel on just that session without cancelling the whole course.",
            },
            {
                "text": "Click 'Cancel Course' on the course overview window.",
                "isCorrect": False,
                "explanation": "Cancel Course cancels ALL sessions across the entire course series.",
            },
            {
                "text": "Remove the instructor assignment from the session to indicate cancellation.",
                "isCorrect": False,
                "explanation": "Removing instructors unassigns staff but leaves the session active on the schedule; toggle Cancel to ON to officially cancel the session.",
            },
        ],
    },
]

POOLS["calendar-custom-courses"] = [
    {
        "id": "cal-custom-1",
        "scenario": "A local scout troop requests a private bouldering clinic outside of standard calendar times. Staff needs to schedule a custom offering.",
        "question": "What permission is required to create a custom course, and how is it initiated from the Calendar?",
        "options": [
            {
                "text": "Requires 'Custom Courses: Create, Edit, and Delete' permission; click 'Add Custom Course' in the Calendar menu and select the plan.",
                "isCorrect": True,
                "explanation": "The Add Custom Course button allows staff with the proper permission to create one-off sessions linked to eligible plans.",
            },
            {
                "text": "Requires 'Facility Settings: Manage Organization' global administrative role.",
                "isCorrect": False,
                "explanation": "It is controlled by the standard Custom Courses: Create, Edit, and Delete permission.",
            },
            {
                "text": "Custom courses can only be scheduled via customer online portal self-service.",
                "isCorrect": False,
                "explanation": "Custom courses are created internally by staff from the Calendar or Plans module.",
            },
        ],
    },
    {
        "id": "cal-custom-2",
        "scenario": "Staff creates a booking for a custom course, but the organizer will be invoiced later rather than paying at the desk today.",
        "question": "How can staff lock in and activate the booking contract without tendering payment in the cart immediately?",
        "options": [
            {
                "text": "Skip adding to the cart and click 'Activate Contract' in the bottom-left corner of the booking setup window.",
                "isCorrect": True,
                "explanation": "Clicking Activate Contract activates the booking agreement immediately while allowing billing to be settled later.",
            },
            {
                "text": "Select 'Invoice Later' as a manual tender method in the Point of Sale cart.",
                "isCorrect": False,
                "explanation": "Activating the contract directly from the setup window confirms the booking without passing through the POS cart.",
            },
            {
                "text": "Redpoint does not allow activating contracts without full payment at time of booking.",
                "isCorrect": False,
                "explanation": "Activate Contract enables booking confirmation with deferred payment.",
            },
        ],
    },
]

POOLS["calendar-detached-courses"] = [
    {
        "id": "cal-detach-1",
        "scenario": "Management edits the recurring plan schedule for a weekly technique class, but several future sessions already contain booked participants.",
        "question": "What causes Redpoint to generate 'Detached Courses', and what does this mean?",
        "options": [
            {
                "text": "Editing or removing a plan schedule with existing bookings detaches those specific sessions to preserve member bookings safely.",
                "isCorrect": True,
                "explanation": "Detaching ensures existing bookings are not deleted or disrupted when schedule rules change.",
            },
            {
                "text": "Detached courses occur when network connectivity drops during booking checkout.",
                "isCorrect": False,
                "explanation": "Detaching is a scheduling safeguard, not a network error.",
            },
            {
                "text": "Detached courses indicate that participant waivers have expired.",
                "isCorrect": False,
                "explanation": "Detaching relates strictly to schedule rule modifications.",
            },
        ],
    },
    {
        "id": "cal-detach-2",
        "scenario": "Staff discovers a detached course session on the calendar and asks what needs to be done with the existing bookings.",
        "question": "How should staff handle the session if they still intend to run the class as scheduled?",
        "options": [
            {
                "text": "The course can run as-is without changes; to open additional online booking spots, create a new course session.",
                "isCorrect": True,
                "explanation": "Detached courses continue to function for check-in and attendance; creating a new session allows taking extra bookings.",
            },
            {
                "text": "All participant contracts must be immediately cancelled and re-entered.",
                "isCorrect": False,
                "explanation": "Booked participants remain safely enrolled on the detached course.",
            },
            {
                "text": "Staff must unlink each customer's membership and convert them to standalone day passes.",
                "isCorrect": False,
                "explanation": "Detached sessions fully support roster check-ins and member attendance in Redpoint.",
            },
        ],
    },
]

POOLS["calendar-contract-end-dates-must-match-error"] = [
    {
        "id": "cal-end-date-1",
        "scenario": "Staff attempts to reschedule a booking to a new session and sees: 'Heads Up! Contract end date must match the course end date.'",
        "question": "What causes this error when rescheduling or editing an existing booking in Redpoint?",
        "options": [
            {
                "text": "The booking's recorded end date/time differs from the course session settings (often due to imported classes or modified course times).",
                "isCorrect": True,
                "explanation": "The error occurs when historical booking end dates do not match the updated course session duration.",
            },
            {
                "text": "The customer's credit card expiration date does not match the class start date.",
                "isCorrect": False,
                "explanation": "Card expiration is unrelated to course end date constraints.",
            },
            {
                "text": "The staff member's login credentials expired mid-session.",
                "isCorrect": False,
                "explanation": "This is a course scheduling data mismatch validation check.",
            },
        ],
    },
    {
        "id": "cal-end-date-2",
        "scenario": "Staff needs to clear the 'Contract end date must match the course end date' error to move the customer to a different session.",
        "question": "What is the recommended solution to fix this end date discrepancy?",
        "options": [
            {
                "text": "Go to Edit Booking > Change Course, rebook into the SAME course session to synchronize end times, then move to the target session.",
                "isCorrect": True,
                "explanation": "Rebooking into the same session updates the contract end date to match the course, allowing subsequent moves.",
            },
            {
                "text": "Void the customer's customer record and recreate their profile.",
                "isCorrect": False,
                "explanation": "Rebooking into the same session resolves the issue without affecting customer records.",
            },
            {
                "text": "Override the course end time in the session details without updating the booking.",
                "isCorrect": False,
                "explanation": "The contract end date must match the session; rebooking into the same session resynchronizes the contract end date with the course.",
            },
        ],
    },
]

POOLS["calendar-move-a-booking-from-one-course-type-to-another"] = [
    {
        "id": "cal-move-type-1",
        "scenario": "A customer enrolled in an Intro to Bouldering class ($35) wants to switch to an Advanced Technique Clinic ($50).",
        "question": "What is the proper workflow in Redpoint to move a booking between different course types?",
        "options": [
            {
                "text": "Cancel the original contract with a refund to account credit, then create a new booking in the desired course and apply the credit at checkout.",
                "isCorrect": True,
                "explanation": "Moving between distinct course types requires cancelling with credit and rebooking into the new course, applying credit toward the balance.",
            },
            {
                "text": "Click 'Change Course' in the booking editor and choose the different course type directly.",
                "isCorrect": False,
                "explanation": "Change Course only moves bookings within the SAME course type; cross-type shifts require cancel with credit and rebooking.",
            },
            {
                "text": "Move the customer directly using the drag-and-drop tool on the visual calendar grid.",
                "isCorrect": False,
                "explanation": "Moving between distinct course types requires cancelling with credit and rebooking into the new course.",
            },
        ],
    },
    {
        "id": "cal-move-type-2",
        "scenario": "Staff is moving a customer's booking to another course type at a different gym facility.",
        "question": "Why must the rebooking step be processed from the facility where the new course takes place?",
        "options": [
            {
                "text": "Because cancelling and rebooking creates a new contract and payment, which must be executed in the hosting facility.",
                "isCorrect": True,
                "explanation": "Unlike same-course rescheduling, creating a new booking requires being in the facility hosting the target course.",
            },
            {
                "text": "Because Redpoint customer accounts cannot be searched outside their home gym.",
                "isCorrect": False,
                "explanation": "Customer records are accessible across organization locations.",
            },
            {
                "text": "Because credit card processors block multi-gym memberships.",
                "isCorrect": False,
                "explanation": "Payment processing supports multi-location organizations.",
            },
        ],
    },
]

POOLS["calendar-program-plans-from-booking-to-check-in"] = [
    {
        "id": "cal-prog-1",
        "scenario": "A youth climber arrives on Saturday morning for a pre-booked Intro to Bouldering clinic scheduled on the gym calendar.",
        "question": "How does the front desk staff member mark the climber present for their session?",
        "options": [
            {
                "text": "Open Calendar > click the session block to view the roster > find the participant and click 'Check In'.",
                "isCorrect": True,
                "explanation": "The session roster allows direct check-in and attendance verification for scheduled programs.",
            },
            {
                "text": "Ring up another Day Pass in the POS cart to force an attendance record.",
                "isCorrect": False,
                "explanation": "Charging another day pass creates double charges and inaccurate inventory counts.",
            },
            {
                "text": "Manually add a calendar note and bypass attendance logging.",
                "isCorrect": False,
                "explanation": "Booked participants should be checked in via the calendar session roster.",
            },
        ],
    },
    {
        "id": "cal-prog-2",
        "scenario": "On the calendar session roster, a booked participant has an amber waiver indicator icon next to their name.",
        "question": "What action must staff take before completing the climber's check-in?",
        "options": [
            {
                "text": "Confirm that a valid liability waiver is signed and on file; have the participant complete a waiver if missing.",
                "isCorrect": True,
                "explanation": "Participants cannot check in to climbing programs without an active, verified waiver.",
            },
            {
                "text": "Ignore the indicator and let them climb without a waiver.",
                "isCorrect": False,
                "explanation": "Allowing climbing without a waiver violates gym safety SOPs and insurance mandates.",
            },
            {
                "text": "Check them in anyway and flag the profile for supervisor review later.",
                "isCorrect": False,
                "explanation": "Waivers must be actively signed and verified before checking participants in.",
            },
        ],
    },
]

POOLS["calendar-move-a-booking-contract-to-a-different-date-or-time"] = [
    {
        "id": "cal-move-dt-1",
        "scenario": "A participant booked for Tuesday's 6:00 PM Technique Clinic calls to reschedule to Thursday's 6:00 PM session of the exact same clinic.",
        "question": "What is the streamlined workflow in Redpoint to move a booking within the same course type?",
        "options": [
            {
                "text": "Open Edit Booking > click 'Change Course' > select the new session date/time from the calendar > click 'Select Course' and confirm OK.",
                "isCorrect": True,
                "explanation": "Moving within the same course type is completed directly using 'Change Course' in the booking edit window.",
            },
            {
                "text": "Cancel the entire contract, refund to the customer's card, and have them re-enter payment online.",
                "isCorrect": False,
                "explanation": "Same-course moves do not require cancellation or re-payment.",
            },
            {
                "text": "Manually adjust the calendar session title on Tuesday to include the participant's name.",
                "isCorrect": False,
                "explanation": "Changing session titles alters the course name for all participants.",
            },
        ],
    },
    {
        "id": "cal-move-dt-2",
        "scenario": "A booking session has already concluded (past its start date/time), and staff needs to move the customer's attendance to an upcoming makeup session.",
        "question": "What permission is required, and how does the interface display the booking?",
        "options": [
            {
                "text": "Requires 'Edit Concluded Contracts' permission; the link changes to 'View Booking', and staff must use the dropdown arrow to select 'Edit Booking'.",
                "isCorrect": True,
                "explanation": "Concluded contracts require special permission and display as View Booking, with Edit Booking accessible via the caret menu.",
            },
            {
                "text": "Concluded bookings can never be modified under any circumstances in Redpoint.",
                "isCorrect": False,
                "explanation": "Staff with proper permissions can move concluded bookings to makeup dates.",
            },
            {
                "text": "Only external third-party software support can move concluded bookings.",
                "isCorrect": False,
                "explanation": "Permissions can be assigned to gym supervisory staff.",
            },
        ],
    },
]

print("Category 3 & 4 loaded.")

# ==========================================
# 5. PRODUCTS & INVENTORY (6 modules)
# ==========================================

POOLS["products-purchase-orders"] = [
    {
        "id": "prod-po-1",
        "scenario": "A retail manager creates an order for 30 chalk pots from an equipment vendor.",
        "question": "Do items on an Open Purchase Order automatically increase physical inventory on hand in Redpoint?",
        "options": [
            {
                "text": "No, Purchase Orders track pending vendor deliveries; inventory on hand only increases when items are received via an Item Receipt.",
                "isCorrect": True,
                "explanation": "Purchase Orders represent pending orders; inventory numbers only update upon creating an Item Receipt.",
            },
            {
                "text": "Yes, saving an Open Purchase Order immediately adds the quantities to physical inventory on hand.",
                "isCorrect": False,
                "explanation": "Inventory is not added to stock until the physical shipment is received into the system.",
            },
            {
                "text": "Inventory on hand updates when the Purchase Order status is changed to 'Submitted'.",
                "isCorrect": False,
                "explanation": "Purchase orders are planning and tracking documents; stock quantities update exclusively when items are received via an Item Receipt.",
            },
        ],
    },
    {
        "id": "prod-po-2",
        "scenario": "While viewing climbing tape stock levels in the Products module, staff notices stock is nearly depleted.",
        "question": "How can staff quickly add this product to an existing or new Purchase Order directly from the product view?",
        "options": [
            {
                "text": "Hover over the location inventory count, click the arrow, select 'Quick Add', and choose an existing PO or click 'Create New'.",
                "isCorrect": True,
                "explanation": "The Quick Add feature on the inventory count popup enables rapid addition to purchase orders or transfers.",
            },
            {
                "text": "Export the product catalog to a spreadsheet and email it to the vendor.",
                "isCorrect": False,
                "explanation": "Quick Add allows adding directly within Redpoint without spreadsheet exports.",
            },
            {
                "text": "Create a restock task in the Support Ticket queue.",
                "isCorrect": False,
                "explanation": "The Quick Add feature directly on the product's inventory popup lets staff add it to an open or new Purchase Order instantly.",
            },
        ],
    },
]

POOLS["products-transfers-between-locations"] = [
    {
        "id": "prod-trans-1",
        "scenario": "Gym Location A is shipping 15 rental harnesses to Gym Location B to prepare for a youth competition.",
        "question": "What is the operational difference between 'Pending' and 'Sent' transfer statuses in Redpoint?",
        "options": [
            {
                "text": "'Pending' keeps items in the Source Facility inventory while building the transfer; 'Sent' deducts them from Source inventory while awaiting receipt at Target.",
                "isCorrect": True,
                "explanation": "Pending allows editing while maintaining source stock; Sent deducts source stock and marks items in transit.",
            },
            {
                "text": "'Pending' deletes items from the master catalog; 'Sent' charges customer accounts.",
                "isCorrect": False,
                "explanation": "Transfers manage stock movement between locations without affecting catalog SKUs or customers.",
            },
            {
                "text": "'Pending' requires physical warehouse verification; 'Sent' automatically posts an invoice credit.",
                "isCorrect": False,
                "explanation": "Transfer statuses reflect physical inventory custody and transit states, not warehouse verification or billing credits.",
            },
        ],
    },
    {
        "id": "prod-trans-2",
        "scenario": "A regional inventory manager logged into Facility A needs to configure a stock transfer between Facility B and Facility C.",
        "question": "Does Redpoint permit changing the Source Facility on a new transfer?",
        "options": [
            {
                "text": "Yes, although Source Facility defaults to the currently logged-in facility, it can be changed to another facility for centralized management.",
                "isCorrect": True,
                "explanation": "Managers can change the Source Facility to coordinate transfers between remote locations.",
            },
            {
                "text": "No, transfers can only originate from the specific physical computer's location.",
                "isCorrect": False,
                "explanation": "Source facility can be changed to facilitate multi-gym inventory operations.",
            },
            {
                "text": "No, inventory cannot be transferred between different gym facilities in Redpoint.",
                "isCorrect": False,
                "explanation": "Redpoint fully supports multi-facility stock transfers.",
            },
        ],
    },
]

POOLS["products-inventory-counts"] = [
    {
        "id": "prod-inv-cnt-1",
        "scenario": "The retail team is conducting a physical inventory audit of climbing shoes and chalk buckets.",
        "question": "How do Inventory On Hand quantities behave during an active inventory count in Redpoint, and what is recommended?",
        "options": [
            {
                "text": "On Hand quantities are dynamic and update live with sales; work with manageable product sets, count promptly, and save frequently.",
                "isCorrect": True,
                "explanation": "Inventory quantities reflect live stock levels and are not frozen; working in small batches and saving often prevents discrepancies.",
            },
            {
                "text": "Redpoint freezes all point of sale transactions across all registers until the count is approved.",
                "isCorrect": False,
                "explanation": "Redpoint is a live system that does not freeze registers during inventory counts.",
            },
            {
                "text": "Stock counts require disconnecting all card reader terminals during the count.",
                "isCorrect": False,
                "explanation": "Inventory counts can be conducted at any time while the facility remains open, tracking live counts dynamically.",
            },
        ],
    },
    {
        "id": "prod-inv-cnt-2",
        "scenario": "Staff finishes scanning items in a Quick Count and notices that an adjustment was created with incorrect counts.",
        "question": "How can staff undo an accidental inventory count adjustment in Redpoint?",
        "options": [
            {
                "text": "Navigate to the Adjustments tab within the count and delete the adjustment entry to reverse the applied updates.",
                "isCorrect": True,
                "explanation": "Deleting the adjustment entry reverses the changes and restores previous inventory numbers, similar to reversing a ledger entry.",
            },
            {
                "text": "Manually ring up an offsetting transaction in the POS cart for each altered SKU.",
                "isCorrect": False,
                "explanation": "Navigating to the count's Adjustments tab and deleting the adjustment reverses the count cleanly without POS workarounds.",
            },
            {
                "text": "Inventory adjustments are permanent and cannot be reversed under any circumstances.",
                "isCorrect": False,
                "explanation": "Redpoint allows deleting adjustments to undo count errors.",
            },
        ],
    },
]

POOLS["products-product-settings"] = [
    {
        "id": "prod-settings-1",
        "scenario": "A retail manager is setting up reorder points for climbing tape sold in cases of 10.",
        "question": "What is the operational function of the 'On Hand Goal' and 'Case Reorder Quantity' fields?",
        "options": [
            {
                "text": "'On Hand Goal' is the target minimum stock level to maintain; 'Case Reorder Quantity' specifies restocking increments (multiples of case pack).",
                "isCorrect": True,
                "explanation": "On Hand Goal defines minimum desired stock, while Case Reorder Quantity ensures restock orders align with vendor packaging multiples.",
            },
            {
                "text": "'On Hand Goal' is the maximum retail price; 'Case Reorder Quantity' is the staff commission percentage.",
                "isCorrect": False,
                "explanation": "Both fields govern inventory reorder reporting, not pricing or commissions.",
            },
            {
                "text": "'On Hand Goal' must equal zero to appear in reorder reports.",
                "isCorrect": False,
                "explanation": "At least one of On Hand Goal or Case Reorder Quantity must be greater than zero to be included in reorder reports.",
            },
        ],
    },
    {
        "id": "prod-settings-2",
        "scenario": "Staff is creating a new climbing shoe model that comes in European sizes 36 through 47.",
        "question": "Which variant option allows pulling in a pre-configured list of shoe sizes instead of typing them manually?",
        "options": [
            {
                "text": "Click 'Import List' to pull in a predefined list created in Lists > Product Lists > Variant Lists.",
                "isCorrect": True,
                "explanation": "Import List brings in pre-configured variant lists (such as shoe sizes), saving time and ensuring consistent sizing naming.",
            },
            {
                "text": "Select 'Free' to force cashiers to key in shoe sizes on every sale.",
                "isCorrect": False,
                "explanation": "Free requires manual entry rather than standardizing on a predefined list.",
            },
            {
                "text": "Variants cannot be created for shoes in Redpoint; each size requires a distinct base product.",
                "isCorrect": False,
                "explanation": "Redpoint supports multi-variant products with shared SKUs and attributes.",
            },
        ],
    },
]

POOLS["products-products-module"] = [
    {
        "id": "prod-mod-1",
        "scenario": "A supervisor is configuring a new retail product in Redpoint.",
        "question": "Which two configuration fields are strictly required when creating a new Product in Redpoint?",
        "options": [
            {
                "text": "A Vendor and a Revenue Account must be assigned to each product.",
                "isCorrect": True,
                "explanation": "Redpoint requires that every product be mapped to a Vendor (Products > Vendors) and a Revenue Account for accounting ledger tracking.",
            },
            {
                "text": "A barcode SKU and an initial physical inventory quantity count.",
                "isCorrect": False,
                "explanation": "Barcodes and starting stock counts are optional; only Vendor and Revenue Account are strictly required to save a product.",
            },
            {
                "text": "An active customer membership plan and a manager signature waiver.",
                "isCorrect": False,
                "explanation": "Products represent retail inventory, not customer agreements.",
            },
        ],
    },
    {
        "id": "prod-mod-2",
        "scenario": "A product has a Default Cost of $12.00, but a vendor shipment invoice indicates the actual wholesale price rose to $13.50 for this batch.",
        "question": "How does Redpoint handle cost updates when receiving inventory?",
        "options": [
            {
                "text": "Staff can update the cost directly in the Purchase Order or Item Receipt, which sets the actual cost specifically for that transaction.",
                "isCorrect": True,
                "explanation": "Default costs auto-populate for convenience, but can be overridden on specific receipts to reflect actual invoice costs.",
            },
            {
                "text": "The system locks costs and rejects receipts if the unit price differs from the default cost.",
                "isCorrect": False,
                "explanation": "Redpoint allows updating costs directly during the receiving workflow.",
            },
            {
                "text": "Staff must delete the product and create a brand new SKU at the higher cost.",
                "isCorrect": False,
                "explanation": "SKUs accommodate price fluctuations across different receiving batches.",
            },
        ],
    },
]

POOLS["products-item-receipts"] = [
    {
        "id": "prod-item-rec-1",
        "scenario": "A box of chalk and carabiners arrives at the gym desk, but no previous Purchase Order was generated in Redpoint.",
        "question": "Can staff receive these items into active inventory without an existing purchase order?",
        "options": [
            {
                "text": "Yes, staff can create a Standalone Item Receipt in Stock Control > Item Receipts without referencing a purchase order.",
                "isCorrect": True,
                "explanation": "Item Receipts can be created against open purchase orders or as standalone entries to add stock directly.",
            },
            {
                "text": "No, Redpoint strictly requires an approved purchase order before any inventory can be accepted.",
                "isCorrect": False,
                "explanation": "Standalone item receipts exist specifically for receiving without prior POs.",
            },
            {
                "text": "Staff must enter them as negative return transactions in the active POS Cart.",
                "isCorrect": False,
                "explanation": "Returns in the cart are customer refunds, not vendor inventory receipts.",
            },
        ],
    },
    {
        "id": "prod-item-rec-2",
        "scenario": "A shipment arrives, but the retail coordinator wants to inspect the items in a back holding area before making them available for customer purchase.",
        "question": "Which Item Receipt status should be used while the shipment is in the holding area?",
        "options": [
            {
                "text": "Set status to 'Received' so items are acknowledged without adding to stock; change to 'Stocked' once placed on retail shelves.",
                "isCorrect": True,
                "explanation": "Received indicates shipment arrival without increasing sellable stock; Stocked adds the quantities to active inventory.",
            },
            {
                "text": "Set status to 'Voided' until ready to put on shelves.",
                "isCorrect": False,
                "explanation": "Voiding cancels the receipt rather than holding it in progress.",
            },
            {
                "text": "Mark the receipt as 'Archived' in Facility Settings.",
                "isCorrect": False,
                "explanation": "The standard statuses are Received (holding) and Stocked (available for sale).",
            },
        ],
    },
]

# ==========================================
# 6. SUPPORT TICKETS (4 modules)
# ==========================================

POOLS["tickets-using-the-ticket-system"] = [
    {
        "id": "tkt-use-1",
        "scenario": "A customer submits a question through the gym website's 'Contact Us' button regarding lost climbing shoes.",
        "question": "Where in Redpoint does this customer message arrive for staff review?",
        "options": [
            {
                "text": "In the Ticket System inbox as an open support ticket containing the customer's contact info and message.",
                "isCorrect": True,
                "explanation": "Website inquiries route directly into the Redpoint Ticket System for staff triaging.",
            },
            {
                "text": "In the general staff notification popup on the active POS screen.",
                "isCorrect": False,
                "explanation": "Tickets arrive digitally in the dedicated Ticket System interface.",
            },
            {
                "text": "As an unassigned system alert in Facility Settings.",
                "isCorrect": False,
                "explanation": "Tickets are managed within the Tickets Module, not facility configuration screens.",
            },
        ],
    },
    {
        "id": "tkt-use-2",
        "scenario": "A staff member wants to document an update on a ticket for other coworkers without sending an email to the customer.",
        "question": "Which feature should staff use when updating the ticket?",
        "options": [
            {
                "text": "Add an 'Internal Note' to the ticket conversation thread.",
                "isCorrect": True,
                "explanation": "Internal notes are visible only to gym staff and are never emailed to the customer.",
            },
            {
                "text": "Post a Public Reply marked with the customer's name.",
                "isCorrect": False,
                "explanation": "Public replies are sent directly to the customer's email address.",
            },
            {
                "text": "Send an external email directly from the staff member's personal inbox.",
                "isCorrect": False,
                "explanation": "Internal notes keep official operational context attached to the ticket in Redpoint.",
            },
        ],
    },
]

POOLS["tickets-manging-ticket-status"] = [
    {
        "id": "tkt-stat-1",
        "scenario": "Staff responds to a customer ticket asking which brand and size of climbing shoes they lost, and needs to wait for their response.",
        "question": "Which ticket status should staff assign to keep the queue organized?",
        "options": [
            {
                "text": "Pending Customer (or Pending), indicating the ticket is awaiting information from the customer.",
                "isCorrect": True,
                "explanation": "Pending status signals that the gym has replied and the next action belongs to the customer.",
            },
            {
                "text": "Closed, permanently archiving the ticket so the customer cannot reply.",
                "isCorrect": False,
                "explanation": "Closing prematurely prevents the customer from providing requested details.",
            },
            {
                "text": "Unassigned and marked as Spam.",
                "isCorrect": False,
                "explanation": "Legitimate customer inquiries should never be marked as spam.",
            },
        ],
    },
    {
        "id": "tkt-stat-2",
        "scenario": "A member's lost shoe inquiry is successfully resolved, and the customer picked up their shoes from the lost & found.",
        "question": "What is the proper final status workflow to complete the ticket in Redpoint?",
        "options": [
            {
                "text": "Mark the ticket as 'Solved'; if no further inquiry is made, the system will finalize it to 'Closed'.",
                "isCorrect": True,
                "explanation": "Setting status to Solved indicates resolution while allowing a grace window before final archival.",
            },
            {
                "text": "Leave the ticket Open indefinitely as an active urgent alert.",
                "isCorrect": False,
                "explanation": "Leaving solved tickets open clutters the active queue and skews response metrics.",
            },
            {
                "text": "Leave the ticket marked as Spam so it does not count against response time metrics.",
                "isCorrect": False,
                "explanation": "Customer inquiries are marked Solved upon resolution.",
            },
        ],
    },
]

POOLS["tickets-predefined-ticket-comments"] = [
    {
        "id": "tkt-predef-1",
        "scenario": "Managers want front desk staff to provide standard, consistent answers to frequent questions about membership freeze policies.",
        "question": "Where in Redpoint are reusable predefined ticket responses configured?",
        "options": [
            {
                "text": "Manage Menu > Organization & Facility Settings > Lists > Administrative Lists > Predefined Ticket Comments.",
                "isCorrect": True,
                "explanation": "Predefined ticket comments are created under Administrative Lists to provide standardized canned responses.",
            },
            {
                "text": "Point of Sale > Options > Staff Alert Notes.",
                "isCorrect": False,
                "explanation": "Staff Alert Notes appear on the POS screen, not in ticket email replies.",
            },
            {
                "text": "In Customer Record > Member Notes under Canned Responses.",
                "isCorrect": False,
                "explanation": "Predefined ticket comments are centrally managed in Organization & Facility Settings > Lists > Administrative Lists.",
            },
        ],
    },
    {
        "id": "tkt-predef-2",
        "scenario": "Staff is replying to a customer inquiry about youth birthday parties in the Tickets module.",
        "question": "What is the recommended best practice when using a predefined response?",
        "options": [
            {
                "text": "Select the response from the Predefined Response dropdown, personalize details (such as names or dates), and click Add Comment.",
                "isCorrect": True,
                "explanation": "Selecting the predefined response and personalizing relevant details maintains brand consistency while addressing the specific inquiry.",
            },
            {
                "text": "Delete the predefined text and type a completely unreviewed personal policy.",
                "isCorrect": False,
                "explanation": "Staff should preserve official brand tone and policies.",
            },
            {
                "text": "Leave the ticket in Internal Note mode so the customer never sees the reply.",
                "isCorrect": False,
                "explanation": "Public replies must be sent to communicate with customers.",
            },
        ],
    },
]

POOLS["tickets-overview-and-set-up"] = [
    {
        "id": "tkt-setup-1",
        "scenario": "Every time a member freezes, thaws, or terminates their membership online, a ticket is created. Staff is overwhelmed by tickets without notes.",
        "question": "Which setting prevents ticket queue clutter when customers perform routine contract status changes online?",
        "options": [
            {
                "text": "Enable 'Auto-Resolve Tickets Without Comments' so only member actions with an attached comment appear in the active tickets queue.",
                "isCorrect": True,
                "explanation": "Auto-resolving tickets without comments keeps routine automated status changes out of the queue while preserving searchable history.",
            },
            {
                "text": "Disable the customer portal completely.",
                "isCorrect": False,
                "explanation": "Disabling the portal removes self-service for all members.",
            },
            {
                "text": "Turn off email forwarding in the facility Microsoft 365 admin center.",
                "isCorrect": False,
                "explanation": "Email forwarding is required for receiving general customer support inquiries.",
            },
        ],
    },
    {
        "id": "tkt-setup-2",
        "scenario": "An email sent to the support inbox does not appear in the active Ticket List, but the customer confirms it was sent.",
        "question": "Where should staff look in Redpoint for suspicious or unrecognized emails?",
        "options": [
            {
                "text": "Check the 'Blocked' tab under Incoming Emails; staff can review the email and choose to 'Create a Ticket' or delete it.",
                "isCorrect": True,
                "explanation": "Incoming emails with unrecognized senders or suspicious content route to the Blocked tab for staff review.",
            },
            {
                "text": "In the Deleted Items folder of the workstation's local email client.",
                "isCorrect": False,
                "explanation": "Redpoint tickets are managed in the cloud platform; incoming emails are routed and filtered inside the Tickets module.",
            },
            {
                "text": "In Organization & Facility Settings under Archived Audit Logs.",
                "isCorrect": False,
                "explanation": "Blocked and unverified support emails route to the Blocked tab in the Tickets module, not general audit logs.",
            },
        ],
    },
]

print("Category 5 & 6 loaded.")

# ==========================================
# 7. HARDWARE & WORKSTATIONS (6 modules)
# ==========================================

POOLS["hardware-membership-gift-cards-barcode-setup-and-ordering"] = [
    {
        "id": "hw-barcode-1",
        "scenario": "A gym is ordering custom physical membership key tags and gift cards from a printing vendor.",
        "question": "What barcode symbology is required, and why does Redpoint discourage sequentially numbered gift cards?",
        "options": [
            {
                "text": "Cards must use Code 39 barcodes; sequential gift card numbers create security risks where customers might guess valid codes and steal balances online.",
                "isCorrect": True,
                "explanation": "Code 39 is the required standard; sequential numbering allows predictable code guessing, which is why non-sequential codes are strongly recommended.",
            },
            {
                "text": "Cards must use QR codes only; 1D optical barcodes are not supported by Redpoint scanners.",
                "isCorrect": False,
                "explanation": "Redpoint uses standard optical Code 39 1D barcodes for physical member keytags and gift cards.",
            },
            {
                "text": "Cards must use magnetic stripes exclusively; optical barcodes are unsupported.",
                "isCorrect": False,
                "explanation": "Redpoint does not support magnetic stripes; optical Code 39 barcodes are required.",
            },
        ],
    },
    {
        "id": "hw-barcode-2",
        "scenario": "A gym previously used sequential gift cards and transitions to randomized barcodes on October 1st.",
        "question": "How can management allow only newly issued random gift cards to be redeemed in their online storefront?",
        "options": [
            {
                "text": "In Storefront Settings > General, enable 'Allow Custom Gift Card To Be Used Online' and set the acceptance date to the transition date.",
                "isCorrect": True,
                "explanation": "The acceptance date ensures that only gift cards issued after the transition date can be redeemed online, protecting older sequential batches.",
            },
            {
                "text": "Manually toggle an online activation checkbox on each individual customer profile.",
                "isCorrect": False,
                "explanation": "The transition date setting in Storefront Settings automatically permits only cards issued after that date to be redeemed online.",
            },
            {
                "text": "Pre-register each card barcode in the physical Register Settings tab.",
                "isCorrect": False,
                "explanation": "Randomized gift cards can be redeemed directly in the online storefront once the transition date is configured.",
            },
        ],
    },
]

POOLS["hardware-kiosks"] = [
    {
        "id": "hw-kiosk-1",
        "scenario": "You are configuring a fleet of Dell Chromebooks and iPads as self-service waiver and check-in kiosks at the gym entrance.",
        "question": "Which settings are essential on the shared Google account and device settings to ensure customer privacy?",
        "options": [
            {
                "text": "Disable autofill, password saving, and spellcheck; run in full-screen/guided access; and set power settings to never sleep.",
                "isCorrect": True,
                "explanation": "Disabling autofill/passwords protects customer data, full-screen prevents tampering, and disabling sleep keeps kiosks responsive.",
            },
            {
                "text": "Enable browser autofill and password saving so returning members do not need to re-type personal information.",
                "isCorrect": False,
                "explanation": "Shared public kiosks must disable autofill and password saving to prevent exposing sensitive personal data between visitors.",
            },
            {
                "text": "Allow automatic operating system updates to run at any time during peak operating hours.",
                "isCorrect": False,
                "explanation": "Kiosks should have updates scheduled carefully to prevent mid-day downtime.",
            },
        ],
    },
    {
        "id": "hw-kiosk-2",
        "scenario": "Customers using in-gym waiver kiosks complain that they are repeatedly prompted with Google CAPTCHA picture challenges.",
        "question": "How can management designate a tablet as a verified gym kiosk to bypass CAPTCHA prompts?",
        "options": [
            {
                "text": "In Build > Storefronts > Manage Kiosks, click 'Add Verified Kiosk' to generate a 6-digit code, then enter that code on the kiosk storefront.",
                "isCorrect": True,
                "explanation": "Entering the 6-digit verification code on the kiosk links the device as an approved in-gym terminal, bypassing CAPTCHA prompts.",
            },
            {
                "text": "Disable internet security firewalls on the building router permanently.",
                "isCorrect": False,
                "explanation": "Disabling firewalls creates security hazards; Redpoint's verified kiosk code solves CAPTCHA natively.",
            },
            {
                "text": "Staff must manually refresh the browser page before each customer approaches the tablet.",
                "isCorrect": False,
                "explanation": "Entering the verified kiosk pairing code registers the device continuously, eliminating manual resets or CAPTCHA challenges.",
            },
        ],
    },
]

POOLS["hardware-network-failover-procedure"] = [
    {
        "id": "hw-failover-1",
        "scenario": "The gym's primary fiber internet goes offline, and the router automatically switches over to a secondary cellular backup (LTE) connection. Staff notices other websites work, but Redpoint fails to load.",
        "question": "Why does this happen, and what is the required fix?",
        "options": [
            {
                "text": "Redpoint whitelists your IP address via Basecamp upon launch; when the internet provider changes, close the browser, restart Basecamp, and relaunch Redpoint.",
                "isCorrect": True,
                "explanation": "Restarting Basecamp detects the new failover IP address and automatically re-whitelists the workstation with Redpoint servers.",
            },
            {
                "text": "Redpoint software deletes all local database files whenever an internet provider changes.",
                "isCorrect": False,
                "explanation": "Redpoint is hosted in the cloud; data is never deleted locally on client machines.",
            },
            {
                "text": "Staff must submit a support ticket to Redpoint HQ to manually update the router MAC address.",
                "isCorrect": False,
                "explanation": "Closing the browser, restarting Basecamp, and relaunching Redpoint automatically captures the new failover IP without manual HQ intervention.",
            },
        ],
    },
    {
        "id": "hw-failover-2",
        "scenario": "A front desk shift supervisor is troubleshooting a computer where Redpoint displays a connection error.",
        "question": "Which symptom confirms that the issue is an IP whitelisting issue following a network failover?",
        "options": [
            {
                "text": "The failover internet connection is active and other websites load normally, but Redpoint specifically will not load or connect.",
                "isCorrect": True,
                "explanation": "When general internet works but Redpoint does not, Basecamp needs to be restarted to re-whitelist the new IP address.",
            },
            {
                "text": "The workstation operating system reports an active network connection, but external websites like Google also fail to resolve.",
                "isCorrect": False,
                "explanation": "If general websites fail to load, the primary and backup internet lines are both down; IP whitelisting specifically occurs when general internet works but Redpoint fails.",
            },
            {
                "text": "The barcode scanner beeps with an error tone when scanning any member keytag.",
                "isCorrect": False,
                "explanation": "Scanner hardware read errors are peripheral issues, unrelated to network failover IP whitelisting.",
            },
        ],
    },
]

POOLS["hardware-receipt-printer-and-cash-drawer-settings"] = [
    {
        "id": "hw-printer-1",
        "scenario": "A cashier tenders a cash payment at the front desk, but the physical APG cash drawer does not pop open.",
        "question": "How is the cash drawer triggered to open in Redpoint's browser-based environment?",
        "options": [
            {
                "text": "The drawer connects to the receipt printer via RJ11 cable and only pops when a print job executes; printer preferences must be set to open drawer on print.",
                "isCorrect": True,
                "explanation": "Redpoint triggers the drawer by sending a minimal print job to the Epson printer, which sends an electrical pulse to the drawer solenoid.",
            },
            {
                "text": "The cash drawer connects directly to the computer via USB and requires proprietary drawer controller software.",
                "isCorrect": False,
                "explanation": "Standard POS cash drawers connect physically to the receipt printer via an RJ11 kickout cable.",
            },
            {
                "text": "The cash drawer must be unlocked manually with a physical key for every cash transaction.",
                "isCorrect": False,
                "explanation": "Cash drawers pop open automatically via an electrical pulse triggered by the receipt print job.",
            },
        ],
    },
    {
        "id": "hw-printer-2",
        "scenario": "Whenever the front desk prints a receipt or test drawer pop, the printer wastes extra thermal paper printing a long web URL at the bottom.",
        "question": "Which browser print setting must be disabled to prevent this?",
        "options": [
            {
                "text": "Uncheck 'Headers and Footers' in the Chrome print options dialog.",
                "isCorrect": True,
                "explanation": "Disabling Headers and Footers prevents the browser from printing URLs and page timestamps on receipts.",
            },
            {
                "text": "Set the paper size to Letter (8.5 x 11) in the browser print dialog.",
                "isCorrect": False,
                "explanation": "Changing paper size does not disable page header and footer URLs.",
            },
            {
                "text": "Enable duplex double-sided printing in system printer preferences.",
                "isCorrect": False,
                "explanation": "Duplex settings govern double-sided output on document printers, not thermal receipt URL footers.",
            },
        ],
    },
]

POOLS["hardware-set-default-browser"] = [
    {
        "id": "hw-browser-1",
        "scenario": "A newly installed front desk computer launches Basecamp links in Microsoft Edge or Safari instead of Google Chrome.",
        "question": "Why must Google Chrome be set as the default web browser for Redpoint Basecamp workstations?",
        "options": [
            {
                "text": "Basecamp is engineered and tested to launch Redpoint sessions and hardware integrations specifically through Google Chrome.",
                "isCorrect": True,
                "explanation": "Redpoint relies on Chrome for tested peripheral driver support, receipt printing, and browser security settings.",
            },
            {
                "text": "Edge and Safari block cloud POS socket communication by default.",
                "isCorrect": False,
                "explanation": "Chrome is the validated standard for peripheral communication, receipt printing, and Basecamp application integration.",
            },
            {
                "text": "Redpoint requires proprietary browser extensions that only run on Chrome OS tablets.",
                "isCorrect": False,
                "explanation": "Redpoint runs as a standard web application launched from Basecamp in Google Chrome on desktop PCs.",
            },
        ],
    },
    {
        "id": "hw-browser-2",
        "scenario": "Staff is setting up a Windows 11 workstation at the reception desk.",
        "question": "Where in the operating system is Google Chrome configured as the default application for web links?",
        "options": [
            {
                "text": "In Windows Settings > Apps > Default apps, search for Google Chrome and set it as the default browser (and optionally for .pdf files).",
                "isCorrect": True,
                "explanation": "Windows 11 configures default browser associations under Settings > Apps > Default apps.",
            },
            {
                "text": "In the Redpoint Customer Portal profile settings under Payment Sources.",
                "isCorrect": False,
                "explanation": "Default application settings belong to the operating system, not the customer portal.",
            },
            {
                "text": "In Windows Device Manager under System Devices.",
                "isCorrect": False,
                "explanation": "Device Manager manages hardware drivers, not default web browser associations.",
            },
        ],
    },
]

POOLS["hardware-workstations-and-hardware"] = [
    {
        "id": "hw-workstation-1",
        "scenario": "A gym owner wants to set up the front desk staff workstations using iPads running Basecamp.",
        "question": "What are the supported operating systems for running Redpoint Basecamp at the front desk?",
        "options": [
            {
                "text": "Mac or Windows PC only; Basecamp (the staff-facing desktop launcher for Redpoint) cannot run on iPads or non-desktop devices.",
                "isCorrect": True,
                "explanation": "Basecamp requires a Mac or Windows desktop computer; iPads are only supported for customer-facing kiosks or mobile waivers.",
            },
            {
                "text": "iOS tablets and Android phones are fully supported for all Basecamp register operations.",
                "isCorrect": False,
                "explanation": "Basecamp is strictly compatible with Mac and Windows PC workstations.",
            },
            {
                "text": "Basecamp runs exclusively in a virtual machine environment managed by remote cloud servers.",
                "isCorrect": False,
                "explanation": "Basecamp installs directly on standard Windows and Mac desktop workstations.",
            },
        ],
    },
    {
        "id": "hw-workstation-2",
        "scenario": "A facility ordering payment terminals from Fiserv considers the Clover Compact device because it has a built-in receipt printer.",
        "question": "What critical hardware limitation applies to the Clover Compact built-in printer in Redpoint?",
        "options": [
            {
                "text": "The built-in printer on the Clover Compact DOES NOT print receipts from Redpoint; a separate receipt printer (like Epson TM-T88) must be purchased.",
                "isCorrect": True,
                "explanation": "The Clover Compact's built-in printer only works with the Clover POS system; a standalone receipt printer is mandatory for Redpoint.",
            },
            {
                "text": "The Clover Compact printer prints Redpoint receipts twice as fast as external printers.",
                "isCorrect": False,
                "explanation": "The built-in printer does not print receipts from Redpoint at all.",
            },
            {
                "text": "The Clover Compact printer requires proprietary high-gloss adhesive sticker rolls.",
                "isCorrect": False,
                "explanation": "The Clover Compact's built-in printer is not supported by Redpoint; a separate receipt printer must be connected.",
            },
        ],
    },
]

# ==========================================
# 8. PAYMENT PROCESSING (5 modules)
# ==========================================

POOLS["payments-fiserv-cardpoint-integration-us-only-getting-started"] = [
    {
        "id": "pay-fiserv-1",
        "scenario": "A US gym is ordering payment terminals from Fiserv for their two front desk registers.",
        "question": "What is the recommended terminal practice, and how does the Ingenico 3600 connect?",
        "options": [
            {
                "text": "Dedicate one terminal per register; Ingenico 3600 connects via Ethernet and power (not directly to the register computer).",
                "isCorrect": True,
                "explanation": "Terminals should not be shared across registers; Ingenico terminals connect to the local network via Ethernet.",
            },
            {
                "text": "Share a single card terminal across multiple registers using a manual USB selector switch.",
                "isCorrect": False,
                "explanation": "Sharing terminals between registers causes transaction collisions and front desk bottlenecks; one terminal per register is strongly recommended.",
            },
            {
                "text": "Connect the terminal directly to the register computer via an RS-232 serial COM cable.",
                "isCorrect": False,
                "explanation": "Ingenico terminals communicate over the local network via Ethernet, not direct serial cables to the PC.",
            },
        ],
    },
    {
        "id": "pay-fiserv-2",
        "scenario": "A gym is considering using the Clover Compact terminal over an LTE cellular connection at an outdoor check-in station.",
        "question": "What operational behavior should staff expect when operating a Clover Compact via LTE?",
        "options": [
            {
                "text": "It operates without an extra LTE data plan out of the box, but transactions can be noticeably slower (up to 10 seconds slower) compared to Ethernet.",
                "isCorrect": True,
                "explanation": "Clover Compact includes built-in LTE connectivity, but cellular latency can add up to 10 seconds per transaction.",
            },
            {
                "text": "It cannot process credit cards outdoors under any circumstances.",
                "isCorrect": False,
                "explanation": "It functions over LTE, but with higher transaction latency.",
            },
            {
                "text": "Staff must connect the terminal to an Ethernet cable at shift close to settle transaction batches.",
                "isCorrect": False,
                "explanation": "CardConnect settlements occur automatically through the cloud gateway without requiring manual physical connections.",
            },
        ],
    },
]

POOLS["payments-payment-processing-and-payment-sources"] = [
    {
        "id": "pay-sources-1",
        "scenario": "Management is setting up 'Credit Card' as a Payment Source in Manage > Org & Facility Settings > Payment Sources.",
        "question": "What do the 'Show at POS' and 'Show in Stored Payment Methods' toggles control?",
        "options": [
            {
                "text": "'Show at POS' enables tendering card sales at the desk; 'Show in Stored Payment Methods' allows saving cards on member profiles for recurring billing.",
                "isCorrect": True,
                "explanation": "Show at POS makes the payment method available in the POS register tender window; Show in Stored Payment Methods enables vaulted card storage.",
            },
            {
                "text": "'Show at POS' enables physical gift card redemption; 'Show in Stored Payment Methods' enables cash payouts.",
                "isCorrect": False,
                "explanation": "These toggles control UI availability in the POS tender window and vaulted profile billing storage.",
            },
            {
                "text": "'Show at POS' waives all credit card processing fees for that register.",
                "isCorrect": False,
                "explanation": "Interchange fees are determined by merchant agreements, not UI toggles.",
            },
        ],
    },
    {
        "id": "pay-sources-2",
        "scenario": "A facility wants to customize how their credit card tender appears to cashiers and portal members.",
        "question": "What does the 'Payment Source Name' field determine in Redpoint?",
        "options": [
            {
                "text": "It defines the label displayed in the POS tender window and on the Customer Portal Payment Methods tab (e.g., 'Credit Card').",
                "isCorrect": True,
                "explanation": "Payment Source Name customizes the label shown to staff and members across the software.",
            },
            {
                "text": "It changes the legal corporate bank entity name registered with the government.",
                "isCorrect": False,
                "explanation": "Legal banking entities are configured with your merchant processor.",
            },
            {
                "text": "It specifies which single card brand (Visa vs Mastercard) is exclusively accepted.",
                "isCorrect": False,
                "explanation": "Major card brands are supported under the configured gateway provider.",
            },
        ],
    },
]

POOLS["payments-stripe-payments-integration-international-customers-only-getting-started"] = [
    {
        "id": "pay-stripe-1",
        "scenario": "An international gym in Europe is setting up Stripe for integrated payments in Redpoint.",
        "question": "What payment capabilities does Redpoint's Stripe integration support?",
        "options": [
            {
                "text": "It supports integrated Credit Card payments (via WisePOS E and online storefront); it does not support direct bank debit transactions.",
                "isCorrect": True,
                "explanation": "Redpoint's Stripe integration supports Credit Card transactions only, not direct bank debits.",
            },
            {
                "text": "It only supports in-person counter checkout and cannot process online storefront transactions.",
                "isCorrect": False,
                "explanation": "Redpoint's Stripe integration supports credit cards for both the in-person WisePOS E terminal and the online web storefront.",
            },
            {
                "text": "It supports direct bank debit exclusively and rejects all credit card brands.",
                "isCorrect": False,
                "explanation": "Credit cards are the supported payment method through Stripe in Redpoint.",
            },
        ],
    },
    {
        "id": "pay-stripe-2",
        "scenario": "An international enterprise operates three gym locations across the UK.",
        "question": "How can Stripe accounts be structured across multiple locations in Redpoint?",
        "options": [
            {
                "text": "Multi-location organizations can configure either a single shared Stripe account across all facilities or separate Stripe accounts per facility.",
                "isCorrect": True,
                "explanation": "Redpoint accommodates both centralized single-account and location-specific multi-account Stripe configurations.",
            },
            {
                "text": "Every individual POS register computer requires its own separate Stripe account.",
                "isCorrect": False,
                "explanation": "Stripe accounts are configured at the organization or facility level, not per individual workstation.",
            },
            {
                "text": "Each register computer must have its own independent merchant tax ID and Stripe account.",
                "isCorrect": False,
                "explanation": "Accounts are configured per organization or facility, not per individual computer.",
            },
        ],
    },
]

POOLS["payments-windcave-integration-setting-up-credentials-international-customers-only"] = [
    {
        "id": "pay-windcave-1",
        "scenario": "An international gym in New Zealand is onboarding with Windcave for card processing.",
        "question": "What verification step must the customer complete before Windcave issues API credentials, and how long does it take?",
        "options": [
            {
                "text": "They receive two emails to verify small test deposit amounts in their bank account, which can add about a week to credentials being issued.",
                "isCorrect": True,
                "explanation": "Two separate bank deposit verifications must be confirmed before credentials are generated by Windcave provisioning.",
            },
            {
                "text": "They must wait for a physical verification letter with a security PIN sent via postal mail.",
                "isCorrect": False,
                "explanation": "Verification occurs digitally via email and bank deposit amount confirmation with Windcave.",
            },
            {
                "text": "API credentials are generated instantly upon initial signup without requiring any bank account confirmation.",
                "isCorrect": False,
                "explanation": "Windcave requires confirming two small test deposits in the merchant's bank account before issuing credentials.",
            },
        ],
    },
    {
        "id": "pay-windcave-2",
        "scenario": "The gym owner receives their provisioning emails from Windcave.",
        "question": "Which credentials are required to connect Windcave to Redpoint HQ?",
        "options": [
            {
                "text": "The REST API Username and REST API Key (generated inside Payline under the 'My User' section).",
                "isCorrect": True,
                "explanation": "Redpoint requires the REST API Username and API Key obtained from the Payline portal.",
            },
            {
                "text": "The gym's primary corporate debit card number and bank account routing number.",
                "isCorrect": False,
                "explanation": "Redpoint connects to Windcave using dedicated REST API credentials (Username and Key), not bank account numbers.",
            },
            {
                "text": "The organization's Google Workspace OAuth client ID and client secret.",
                "isCorrect": False,
                "explanation": "Windcave authentication uses Payline REST API credentials, not Google Workspace keys.",
            },
        ],
    },
]

POOLS["payments-wisepos-e-credit-card-reader-pairing"] = [
    {
        "id": "pay-wisepos-1",
        "scenario": "You are configuring a new BBPOS WisePOS E smart card reader at Register 2.",
        "question": "What screen gesture and default administrative PIN code are required to access the terminal pairing menu?",
        "options": [
            {
                "text": "Swipe right from the left screen edge, tap Settings, and input standard PIN code 07139.",
                "isCorrect": True,
                "explanation": "Swiping from the left edge reveals the diagnostics menu, secured by Stripe's standard terminal PIN 07139.",
            },
            {
                "text": "Press and hold the power button for 10 seconds and enter PIN 00000.",
                "isCorrect": False,
                "explanation": "Holding the power button powers off the terminal; swiping right from the left screen edge opens the settings menu.",
            },
            {
                "text": "Tap the center of the screen five times in rapid succession and enter PIN 11111.",
                "isCorrect": False,
                "explanation": "Tapping the screen does not open terminal settings; Stripe uses an edge swipe gesture with PIN 07139.",
            },
        ],
    },
    {
        "id": "pay-wisepos-2",
        "scenario": "Your facility is preparing for a scheduled software cutover to Redpoint this coming Monday morning.",
        "question": "Why must staff wait until the official Go-Live date before pairing existing card readers to Redpoint?",
        "options": [
            {
                "text": "Pairing a reader to Redpoint immediately binds its cloud token, disconnecting it from your legacy POS software.",
                "isCorrect": True,
                "explanation": "Terminals can only connect to one active cloud platform at a time; pairing early will break active counter checkout on legacy systems.",
            },
            {
                "text": "Stripe gateways block pairing requests during non-standard banking settlement hours.",
                "isCorrect": False,
                "explanation": "Terminals can be paired 24/7, but pairing reassigns the terminal immediately away from legacy POS systems.",
            },
            {
                "text": "Redpoint servers reject terminal pairing requests outside of standard banking business hours.",
                "isCorrect": False,
                "explanation": "Terminal pairing is available 24/7 in Redpoint settings.",
            },
        ],
    },
    {
        "id": "pay-wisepos-3",
        "scenario": "A WisePOS E terminal is connected to the gym Wi-Fi but displays 'Reader Offline' when initiating checkout from Redpoint.",
        "question": "What is the most common network requirement to verify on the gym's Wi-Fi router?",
        "options": [
            {
                "text": "Ensure the terminal and workstation are on the same local subnet and that local client isolation / peer blocking is disabled.",
                "isCorrect": True,
                "explanation": "Client isolation features on guest Wi-Fi networks block terminal communication with desk workstations.",
            },
            {
                "text": "Disable WPA2/WPA3 encryption on the Wi-Fi router to permit unsecured terminal pairing.",
                "isCorrect": False,
                "explanation": "Disabling Wi-Fi encryption compromises network security; card terminals require secure WPA2/WPA3 networks without client isolation.",
            },
            {
                "text": "Assign a public dynamic DNS domain name to each individual card terminal.",
                "isCorrect": False,
                "explanation": "Terminals connect via local IP networking; disabling client isolation allows workstations to communicate with the reader.",
            },
        ],
    },
]

# ==========================================
# 9. STAFF ONBOARDING (3 modules)
# ==========================================

POOLS["onboarding-intro-video-and-station-primer"] = [
    {
        "id": "intro-video-1",
        "scenario": "A front desk staff member is ringing up a walk-in guest who wants to climb for the afternoon.",
        "question": "Why should a Day Pass be sold as a Contract Plan rather than a basic Product in Redpoint?",
        "options": [
            {
                "text": "Contract plans prompt with a check-in enrollment window upon sale completion, properly attaching the visit to the customer's profile.",
                "isCorrect": True,
                "explanation": "Contracts link the day pass enrollment directly to the climber, allowing immediate check-in and waiver verification.",
            },
            {
                "text": "Basic products cannot accept credit card payments at the point of sale.",
                "isCorrect": False,
                "explanation": "Both products and contracts accept credit card, cash, and stored payment methods.",
            },
            {
                "text": "Selling a contract bypasses state and local sales taxes.",
                "isCorrect": False,
                "explanation": "Tax rules apply equally based on the taxable configuration of the item.",
            },
        ],
    },
    {
        "id": "intro-video-2",
        "scenario": "It is closing time and the front desk staff member is preparing the cash drawer for the night.",
        "question": "What is the primary purpose of performing a Register Reconciliation (Z-Out)?",
        "options": [
            {
                "text": "To count actual cash and checks in the drawer, verify drawer balances against expected sales, and settle the register for the day.",
                "isCorrect": True,
                "explanation": "Z-Out settles the drawer, captures over/under discrepancies, and ensures accounting accuracy.",
            },
            {
                "text": "To wipe all customer profiles and payment histories recorded that day.",
                "isCorrect": False,
                "explanation": "Customer data is never deleted during drawer reconciliation.",
            },
            {
                "text": "To export daily accounting logs to a local spreadsheet without closing drawer batches.",
                "isCorrect": False,
                "explanation": "Z-Out settles the active drawer session and records actual currency counts.",
            },
        ],
    },
    {
        "id": "intro-video-3",
        "scenario": "A customer requests a refund and cancellation for a pass contract that was confirmed earlier today.",
        "question": "What is the preferred method to cancel the contract and issue the refund or credit?",
        "options": [
            {
                "text": "Initiate 'Cancel Contract' from the Customer Record, which cleanly cancels the contract and issues a refund/credit without skewing termination reports.",
                "isCorrect": True,
                "explanation": "Cancelling directly from the customer record avoids marking the membership as terminated and maintains clean analytics.",
            },
            {
                "text": "Manually void the initial payment in POS history while leaving the active contract open.",
                "isCorrect": False,
                "explanation": "Voiding only the payment leaves an unpaid active contract balance on the customer account.",
            },
            {
                "text": "Manually issue a gift card and tell the customer cash refunds are never possible.",
                "isCorrect": False,
                "explanation": "Staff can refund to original payment methods or account credit according to gym policy.",
            },
        ],
    },
]

POOLS["onboarding-key-terms-and-concepts"] = [
    {
        "id": "kt-1",
        "scenario": "A new front desk staff member is learning the distinction between a Customer Record and an Online Profile in Redpoint.",
        "question": "What is the primary difference between a Customer Record and an Online Profile?",
        "options": [
            {
                "text": "The Customer Record is the internal gym record holding bookings, waivers, and billing history; the Online Profile is the customer's portal login credentials.",
                "isCorrect": True,
                "explanation": "Customer Records store operational data within Redpoint, while Online Profiles enable member self-service via the web portal.",
            },
            {
                "text": "Customer Records can only be accessed on desktop PCs, while Online Profiles only work on smartphones.",
                "isCorrect": False,
                "explanation": "Both are accessible across supported devices.",
            },
            {
                "text": "They are completely identical terms with no operational difference in the system.",
                "isCorrect": False,
                "explanation": "A customer can exist in Redpoint as a customer record before they ever create an online profile login.",
            },
        ],
    },
    {
        "id": "kt-2",
        "scenario": "During shift training, a supervisor asks why Day Passes are created as Contract Plans rather than simple inventory Products.",
        "question": "What operational capability do Contract Plans provide that standard Products do not?",
        "options": [
            {
                "text": "Contracts require participant enrollments and automatically trigger check-in prompts upon checkout completion.",
                "isCorrect": True,
                "explanation": "Contracts link the visit directly to participant profiles for safety waivers and check-in tracking.",
            },
            {
                "text": "Contract Plans are exempt from credit card processing fees.",
                "isCorrect": False,
                "explanation": "Payment processing fees apply equally to all transactions.",
            },
            {
                "text": "Products cannot be returned or refunded at the front desk.",
                "isCorrect": False,
                "explanation": "Both products and contracts have established refund procedures.",
            },
        ],
    },
]

POOLS["onboarding-onboarding-syllabus"] = [
    {
        "id": "onboard-syl-1",
        "scenario": "A general manager is preparing front desk staff for the upcoming Redpoint go-live date.",
        "question": "What does the Redpoint Onboarding Syllabus recommend regarding staff practice before launch?",
        "options": [
            {
                "text": "Provide a 1-2 hour training session on a back-office practice computer so staff can practice usual workflows and identify permission gaps.",
                "isCorrect": True,
                "explanation": "A 1-2 hour practice session on a back-office computer helps staff master day passes, promos, and duplicate merges, while uncovering missing staff permissions before launch.",
            },
            {
                "text": "Have staff learn live on the first day of business during peak check-in rush hours without prior practice.",
                "isCorrect": False,
                "explanation": "Hands-on practice before launch ensures smooth operations and avoids customer wait times.",
            },
            {
                "text": "Rely exclusively on self-paced reading of documentation manuals without hands-on practice in the software.",
                "isCorrect": False,
                "explanation": "Hands-on practice on a back-office terminal is essential to build staff confidence and uncover permission gaps before go-live.",
            },
        ],
    },
    {
        "id": "onboard-syl-2",
        "scenario": "During final pre-launch checks, a manager verifies the waiver setup in Plan Config.",
        "question": "What is the recommended configuration for the Waiver Agreement Dates spoke versus the Customer Custom Attribute toggle?",
        "options": [
            {
                "text": "The Agreement Dates spoke on the waiver plan should be OPEN-ENDED; waiver expiration is managed via the Customer Custom Attribute toggle to trigger re-signing.",
                "isCorrect": True,
                "explanation": "Setting waiver agreement dates to open-ended allows customer custom attributes to control annual renewal reminders and expiration triggers.",
            },
            {
                "text": "The Agreement Dates spoke must expire every 24 hours to force daily re-signing at the desk.",
                "isCorrect": False,
                "explanation": "24-hour expiration would force members to re-sign waivers on every visit.",
            },
            {
                "text": "Waivers should never be configured in Plan Config and should be stored exclusively on paper.",
                "isCorrect": False,
                "explanation": "Redpoint handles digital waivers and attachment archiving automatically.",
            },
        ],
    },
]

print(f"Total curated module pools configured: {len(POOLS)}")

# Now generate lib/quizzes.ts
ts_header = """export interface QuizOption {
  text: string;
  isCorrect: boolean;
  explanation: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  scenario?: string;
  options: QuizOption[];
}

export interface ModuleQuizData {
  slug: string;
  title: string;
  questions: QuizQuestion[];
}

/**
 * Fisher-Yates shuffle helper for true random array permutation.
 */
function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Extensive question banks for Redpoint modules.
 * Every module contains curated scenario questions testing specific procedures, click paths, and operational rules.
 */
export const CURATED_QUESTION_POOLS: Record<string, QuizQuestion[]> = """

ts_footer = """;

/**
 * Procedural scenario question bank generator fallback for any custom or new module.
 * Creates 4 realistic, distinct scenario checks tailored to the specific module title and category.
 */
function generateDynamicPool(slug: string, title: string, category: string, content: string): QuizQuestion[] {
  const cleanTitle = title.replace(/^Modules\\s*-\\s*/i, "").trim();

  return [
    {
      id: `${slug}-pool-1`,
      scenario: `A customer or supervisor requests assistance with the "${cleanTitle}" procedure at the ${category} station.`,
      question: `What is the primary operational requirement in Redpoint to execute this workflow accurately?`,
      options: [
        {
          text: `Follow the step-by-step checklist documented for "${cleanTitle}" to maintain ledger, waiver, and profile consistency.`,
          isCorrect: true,
          explanation: `Adhering to standard operating procedures ensures accurate transactions and record integrity.`,
        },
        {
          text: `Apply a temporary manual price override and submit an administrative ticket to review the records next week.`,
          isCorrect: false,
          explanation: `Manual overrides bypass system audit controls and create reconciliation discrepancies for accounting teams.`,
        },
        {
          text: `Bypass the primary interface and execute unverified manual database adjustments.`,
          isCorrect: false,
          explanation: `Staff should always use the verified Redpoint user interface to ensure automated business rules trigger properly.`,
        },
      ],
    },
    {
      id: `${slug}-pool-2`,
      scenario: `You are finalizing record updates during the "${cleanTitle}" process.`,
      question: `Which verification check is essential before concluding the task and closing the active drawer?`,
      options: [
        {
          text: `Confirm transaction balances, verify customer profile bindings, and ensure changes are saved successfully in Redpoint.`,
          isCorrect: true,
          explanation: `Verifying profile linkages and confirming successful persistence prevents lost changes and billing issues.`,
        },
        {
          text: `Close the active browser window immediately before confirming the save confirmation prompt.`,
          isCorrect: false,
          explanation: `Closing tabs before confirming save responses risks dropping pending updates and unfinalized transactions.`,
        },
        {
          text: `Delete the customer's prior transaction history to ensure the newly saved changes take priority in reporting.`,
          isCorrect: false,
          explanation: `Historical records are critical for financial audits and legal liability compliance and must never be deleted.`,
        },
      ],
    },
    {
      id: `${slug}-pool-3`,
      scenario: `An exception or validation warning occurs while executing the "${cleanTitle}" procedure during a busy shift.`,
      question: `What is the correct protocol to resolve the issue without disrupting counter service?`,
      options: [
        {
          text: `Review the specific error message, verify prerequisite fields (such as waiver status or active terms), and consult SOP reference guides.`,
          isCorrect: true,
          explanation: `Error messages in Redpoint indicate missing prerequisites or validation conflicts that can be systematically checked.`,
        },
        {
          text: `Repeatedly click the submit button without checking prerequisite fields.`,
          isCorrect: false,
          explanation: `Repeated rapid clicks risk generating duplicate records or causing submission conflicts.`,
        },
        {
          text: `Cancel the entire customer account and create a duplicate profile with placeholder information.`,
          isCorrect: false,
          explanation: `Creating duplicate accounts creates split records and causes future billing errors.`,
        },
      ],
    },
    {
      id: `${slug}-pool-4`,
      scenario: `A new front desk team member asks why the "${cleanTitle}" guidelines emphasize strict adherence to Redpoint SOPs.`,
      question: `How does following standard ${category} station workflows protect gym operations?`,
      options: [
        {
          text: `It ensures accurate accounting ledgers, maintains legal liability compliance, and prevents duplicate billing errors.`,
          isCorrect: true,
          explanation: `Standardized operational workflows safeguard gym revenue, member satisfaction, and statutory compliance.`,
        },
        {
          text: `It bypasses the need for customer signed liability waivers.`,
          isCorrect: false,
          explanation: `Operational procedures enforce waiver compliance rather than bypassing it.`,
        },
        {
          text: `It exempts all transactions from payment processor fees.`,
          isCorrect: false,
          explanation: `Processor fees apply to credit card transactions regardless of workflow adherence.`,
        },
      ],
    },
  ];
}

/**
 * Returns a randomized subset of questions with randomized option orders for any module.
 * No two quiz attempts will present the exact same question order or option positioning.
 */
export function getRandomQuizQuestions(
  slug: string,
  title: string,
  category: string,
  content: string,
  count: number = 2
): QuizQuestion[] {
  const basePool = CURATED_QUESTION_POOLS[slug] || generateDynamicPool(slug, title, category, content);

  // 1. Shuffle question pool
  const shuffledQuestions = shuffleArray(basePool);

  // 2. Pick 'count' questions
  const selected = shuffledQuestions.slice(0, Math.min(count, shuffledQuestions.length));

  // 3. Shuffle options for each selected question so option A/B/C order is also randomized!
  return selected.map((q) => ({
    ...q,
    options: shuffleArray(q.options),
  }));
}

/**
 * Legacy compatibility helper.
 */
export function getQuizForModule(slug: string, title: string, category: string, content: string): QuizQuestion[] {
  return getRandomQuizQuestions(slug, title, category, content, 2);
}
"""

with open("lib/quizzes.ts", "w", encoding="utf-8") as f:
    f.write(ts_header)
    f.write(json.dumps(POOLS, indent=2))
    f.write(ts_footer)

print("lib/quizzes.ts successfully written!")
