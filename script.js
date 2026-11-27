
/* =========================================
   STV — WEBSITE JAVASCRIPT
   Source-to-Transaction Verification
========================================= */

/*
 IMPORTANT:
 Replace this placeholder with your n8n
 Transaction Verification Webhook URL.

 Keep this as a test URL until you are ready
 to activate your production workflow.
*/

const N8N_WEBHOOK_URL = "https://axelthepolymath.app.n8n.cloud/webhook-test/stv-transaction";


/* =========================================
   DASHBOARD DATA
========================================= */

let agreementCount = 0;
let transactionCount = 0;
let verifiedCount = 0;
let discrepancyCount = 0;

function updateDashboard() {
    document.getElementById("agreementCount").textContent = agreementCount;
    document.getElementById("transactionCount").textContent = transactionCount;
    document.getElementById("verifiedCount").textContent = verifiedCount;
    document.getElementById("discrepancyCount").textContent = discrepancyCount;
}


/* =========================================
   AGREEMENT UPLOAD
========================================= */

const agreementForm = document.getElementById("agreementForm");

agreementForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const formData = new FormData(agreementForm);
    const file = formData.get("agreement_file");

    if (!file || file.size === 0) {
        alert("Please select an agreement PDF.");
        return;
    }

    if (file.type !== "application/pdf") {
        alert("Please upload a PDF document.");
        return;
    }

    /*
      This currently provides a local interface only.
      The document is NOT yet stored or sent to n8n.
      We will connect a separate secure upload workflow.
    */

    agreementCount++;
    updateDashboard();

    alert(
        "Agreement information received by the website. " +
        "Document storage and n8n upload integration are not connected yet."
    );

    agreementForm.reset();
});


/* =========================================
   TRANSACTION SUBMISSION
========================================= */

const transactionForm = document.getElementById("transactionForm");

transactionForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const submitButton = transactionForm.querySelector(
        'button[type="submit"]'
    );

    if (!N8N_WEBHOOK_URL.startsWith("https://")) {
        alert("Please add your n8n webhook URL in script.js first.");
        return;
    }

    const formData = new FormData(transactionForm);

    const transaction = {
        transaction_reference: formData.get("transaction_reference"),
        company_name: formData.get("company_name"),
        supplier_name: formData.get("supplier_name"),
        description: formData.get("description"),
        agreement_reference: formData.get("agreement_reference"),
        transaction_amount: Number(formData.get("transaction_amount")),
        tax_amount: Number(formData.get("tax_amount") || 0),
        currency: formData.get("currency"),
        transaction_date: formData.get("transaction_date"),
        payment_due_date: formData.get("payment_due_date"),
        transaction_type: formData.get("transaction_type"),
        payment_method: formData.get("payment_method"),
        account_category: formData.get("account_category"),
        submitted_by: formData.get("submitted_by")
    };

    if (
        !Number.isFinite(transaction.transaction_amount) ||
        transaction.transaction_amount < 0 ||
        !Number.isFinite(transaction.tax_amount) ||
        transaction.tax_amount < 0
    ) {
        alert("Please enter valid non-negative transaction amounts.");
        return;
    }

    try {
        submitButton.disabled = true;
        submitButton.textContent = "Submitting...";

        const response = await fetch(N8N_WEBHOOK_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(transaction)
        });

        if (!response.ok) {
            throw new Error("The n8n server returned an error.");
        }

        const result = await response.json();

        transactionCount++;

        displayVerificationResult(transaction, result);
        updateDashboard();

        alert("Transaction submitted successfully.");

        transactionForm.reset();

    } catch (error) {
        console.error("STV submission error:", error);

        alert(
            "The transaction could not be submitted. " +
            "Check your webhook URL, n8n workflow, and CORS settings."
        );

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Submit Transaction for Verification";
    }
});


/* =========================================
   DISPLAY VERIFICATION RESULTS
========================================= */

function displayVerificationResult(transaction, result) {

    const verificationTable = document.getElementById("verificationTable");
    const reviewTable = document.getElementById("reviewTable");

    const status = result.status || "PENDING HUMAN REVIEW";

    const row = document.createElement("tr");

    const values = [
        transaction.transaction_reference,
        transaction.agreement_reference,
        transaction.transaction_amount.toFixed(2) + " " + transaction.currency,
        status
    ];

    values.forEach(function(value) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
    });

    if (
        verificationTable.children.length === 1 &&
        verificationTable.textContent.includes("No verification results")
    ) {
        verificationTable.innerHTML = "";
    }

    verificationTable.appendChild(row);

    if (status === "VERIFIED") {
        verifiedCount++;
    }

    if (status === "DISCREPANCY DETECTED") {
        discrepancyCount++;
    }

    const reviewRow = document.createElement("tr");

    const reviewValues = [
        transaction.transaction_reference,
        result.message || "Review verification evidence",
        "Pending accountant review"
    ];

    reviewValues.forEach(function(value) {
        const cell = document.createElement("td");
        cell.textContent = value;
        reviewRow.appendChild(cell);
    });

    const actionCell = document.createElement("td");
    actionCell.textContent = "Manual review required";
    reviewRow.appendChild(actionCell);

    if (
        reviewTable.children.length === 1 &&
        reviewTable.textContent.includes("No transactions awaiting review")
    ) {
        reviewTable.innerHTML = "";
    }

    reviewTable.appendChild(reviewRow);
}


/* =========================================
   INITIALIZE WEBSITE
========================================= */

updateDashboard();

console.log("STV website JavaScript loaded successfully.");
