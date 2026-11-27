
/* =========================================
   STV — SOURCE-TO-TRANSACTION VERIFICATION
========================================= */

const N8N_TRANSACTION_WEBHOOK_URL =
  "https://axelthepolymath.app.n8n.cloud/webhook/stv-transaction";

const N8N_AGREEMENT_WEBHOOK_URL =
  "https://axelthepolymath.app.n8n.cloud/webhook/stv-agreement-upload";

/* Dashboard counters */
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

/* Read n8n responses safely */
async function readResponse(response) {
  const raw = await response.text();

  if (!raw) return {};

  try {
    return JSON.parse(raw);
  } catch {
    return { message: raw };
  }
}

/* =========================================
   AGREEMENT UPLOAD — PDF
========================================= */

const agreementForm = document.getElementById("agreementForm");

agreementForm.addEventListener("submit", async function(event) {
  event.preventDefault();

  const button = agreementForm.querySelector('button[type="submit"]');
  const formData = new FormData(agreementForm);
  const file = formData.get("agreement_file");

  if (!file || !file.name) {
    alert("Please select a signed agreement PDF.");
    return;
  }

  if (
    file.type !== "application/pdf" &&
    !file.name.toLowerCase().endsWith(".pdf")
  ) {
    alert("Only PDF agreements are accepted.");
    return;
  }

  try {
    button.disabled = true;
    button.textContent = "Uploading agreement...";

    const response = await fetch(N8N_AGREEMENT_WEBHOOK_URL, {
      method: "POST",
      body: formData
    });

    const result = await readResponse(response);

    if (!response.ok) {
      throw new Error(
        result.message || result.error ||
        `Agreement submission failed (${response.status}).`
      );
    }

    agreementCount++;
    updateDashboard();

    alert(
      "Agreement submitted to STV.\n\n" +
      "Reference: " + (result.agreement_reference || formData.get("agreement_reference")) +
      "\nStatus: " + (result.status || "Received") +
      (result.source_id ? "\nSource ID: " + result.source_id : "") +
      (result.message ? "\n" + result.message : "")
    );

    agreementForm.reset();

  } catch (error) {
    console.error("STV agreement upload error:", error);
    alert("Agreement upload failed: " + error.message);

  } finally {
    button.disabled = false;
    button.textContent = "Upload Agreement";
  }
});

/* =========================================
   TRANSACTION SUBMISSION — JSON
========================================= */

const transactionForm = document.getElementById("transactionForm");

transactionForm.addEventListener("submit", async function(event) {
  event.preventDefault();

  const button = transactionForm.querySelector('button[type="submit"]');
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
    button.disabled = true;
    button.textContent = "Submitting transaction...";

    const response = await fetch(N8N_TRANSACTION_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(transaction)
    });

    const result = await readResponse(response);

    if (!response.ok) {
      throw new Error(
        result.message || result.error ||
        `Transaction submission failed (${response.status}).`
      );
    }

    transactionCount++;

    displayVerificationResult(transaction, result);
    updateDashboard();

    alert(
      "Transaction received by STV.\n\n" +
      "Status: " + (result.status || "Pending review") +
      (result.message ? "\n" + result.message : "")
    );

    transactionForm.reset();

  } catch (error) {
    console.error("STV transaction error:", error);
    alert("Transaction submission failed: " + error.message);

  } finally {
    button.disabled = false;
    button.textContent = "Submit Transaction for Verification";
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

  if (verificationTable.textContent.includes("No verification results")) {
    verificationTable.innerHTML = "";
  }

  verificationTable.appendChild(row);

  if (status === "VERIFIED") verifiedCount++;
  if (status === "DISCREPANCY DETECTED") discrepancyCount++;

  const reviewRow = document.createElement("tr");

  const reviewValues = [
    transaction.transaction_reference,
    result.message || result.explanation || "Review verification evidence",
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

  if (reviewTable.textContent.includes("No transactions awaiting review")) {
    reviewTable.innerHTML = "";
  }

  reviewTable.appendChild(reviewRow);
}

/* Initialize */
updateDashboard();

console.log("STV connected to its production webhook URLs.");

