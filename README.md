# 🏢 Procure-to-Pay (P2P) Data Validation & Reconciliation

A SQL-based data validation project designed to improve data accuracy and identify discrepancies across the Procure-to-Pay (P2P) business process.

## 📌 Project Overview

The Procure-to-Pay (P2P) process involves multiple stages, from supplier management and purchase order creation to goods receipt and invoice processing.

This project focuses on validating transactional data across these stages using PostgreSQL. It implements **Three-Way Matching** to compare Purchase Orders (POs), Goods Receipts (GRs), and Supplier Invoices to identify mismatches, missing records, and potential payment discrepancies.

The project also generates exception reports to help identify records requiring further investigation before invoice approval and payment.

## 🎯 Business Objectives

- Validate supplier and procurement transaction data.
- Perform three-way matching between purchase orders, goods receipts, and invoices.
- Identify quantity and amount mismatches.
- Detect missing or duplicate transaction records.
- Generate exception reports for reconciliation.
- Improve data accuracy and procurement process visibility.

## 🚀 Key Features

- **Supplier Data Validation:** Checks supplier records for missing or inconsistent information.
- **Purchase Order Validation:** Validates purchase order details and transaction values.
- **Goods Receipt Validation:** Compares received quantities against ordered quantities.
- **Three-Way Matching:** Reconciles PO, GR, and invoice records.
- **Invoice Validation:** Identifies discrepancies in invoice amounts and quantities.
- **Exception Reporting:** Categorizes mismatched and incomplete transactions.
- **SQL-Based Analysis:** Uses joins, aggregations, subqueries, and conditional logic to validate business data.

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Database | PostgreSQL |
| Query Language | SQL |
| Data Validation | SQL Queries |
| Data Reconciliation | Three-Way Matching |
| Reporting | Excel |
| Development Tools | pgAdmin, VS Code |
| Version Control | Git, GitHub |

## 🏗️ Procure-to-Pay Workflow

```text
       Supplier Management
                |
                v
       Purchase Order (PO)
                |
                v
       Goods Receipt (GR)
                |
                v
       Supplier Invoice
                |
                v
        Three-Way Matching
                |
         +------+------+
         |             |
         v             v
       Match        Mismatch
         |             |
         v             v
   Ready for       Exception
   Approval        Reporting
         |             |
         v             v
      Payment     Investigation
```

## 🗄️ Database Design

The project uses PostgreSQL with the following core tables:

| Table | Description |
|---|---|
| suppliers | Stores supplier information |
| purchase_orders | Stores purchase order details |
| goods_receipts | Stores received goods and quantities |
| invoices | Stores supplier invoice details |

### Three-Way Matching Logic

The project compares three important transaction records:

1. **Purchase Order:** What quantity and amount were ordered?
2. **Goods Receipt:** What quantity was actually received?
3. **Supplier Invoice:** What quantity and amount were billed?

The validation process identifies:

- Purchase orders without corresponding goods receipts.
- Goods receipts without matching invoices.
- Invoice amounts that differ from purchase order values.
- Quantity mismatches between ordered, received, and invoiced goods.
- Duplicate or incomplete invoice records.

## 🧪 SQL Concepts Implemented

- SELECT, WHERE, ORDER BY
- INNER JOIN, LEFT JOIN
- GROUP BY and HAVING
- Aggregate Functions
- CASE Statements
- Subqueries
- Common Table Expressions (CTEs)
- Data Validation and Reconciliation
- NULL and Duplicate Record Detection

## 📊 Expected Project Outputs

- Supplier validation results.
- Purchase order and goods receipt reconciliation.
- Three-way matching results.
- Invoice discrepancy reports.
- Exception reports highlighting records requiring investigation.

## 📂 Project Structure

```text
Procure-to-Pay-Data-Validation/
│
├── database/
│   ├── schema.sql
│   └── sample_data.sql
│
├── sql/
│   ├── supplier_validation.sql
│   ├── po_validation.sql
│   ├── goods_receipt_validation.sql
│   ├── three_way_matching.sql
│   └── exception_reporting.sql
│
├── reports/
│   └── exception_report.xlsx
│
├── screenshots/
│
├── README.md
└── .gitignore
```

*Note: Update the structure to match the actual files in your repository.*

## ⚙️ Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/Jagruti1115/Procure-to-Pay-Data-Validation.git
```

### 2. Navigate to the Project

```bash
cd Procure-to-Pay-Data-Validation
```

### 3. Set Up PostgreSQL

- Install PostgreSQL.
- Open pgAdmin or your preferred SQL client.
- Create a database named `procure_to_pay`.
- Execute the database schema script.
- Load the sample transactional data.

### 4. Execute SQL Queries

Run the SQL scripts in the following sequence:

1. Supplier validation.
2. Purchase order validation.
3. Goods receipt validation.
4. Three-way matching.
5. Exception reporting.

### 5. Review Results

Examine the query outputs and generated exception reports to identify discrepancies and validate procurement transactions.

## 🔮 Future Enhancements

- Develop an interactive procurement analytics dashboard.
- Automate data validation and reconciliation.
- Integrate Excel-based exception reporting.
- Add supplier performance analysis.
- Implement automated alerts for invoice discrepancies.
- Integrate with ERP and procurement platforms.

## 👩‍💻 Project Information

**Project Name:** Procure-to-Pay Data Validation & Reconciliation

**Domain:** Procurement Technology / Finance Operations / Data Analytics

**Database:** PostgreSQL

**Query Language:** SQL

**Developed by:** Jagruti Anil Patil

---

⭐ If you find this project useful, consider giving this repository a star!

**Turning procurement transactions into accurate, validated, and actionable business data.**
