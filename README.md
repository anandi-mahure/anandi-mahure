![Anandi Mahure, Data Engineer. Pipelines that catch the wrong numbers nobody notices. SQL, Python, PySpark, Databricks, Delta Lake, dbt](assets/header.png)

# Anandi Mahure, Data Engineer

SQL, Python and PySpark pipelines with checks at every layer, from a background in regulated insurance data.

**[Portfolio and live demo](https://anandi-mahure.netlify.app)** | **[CV (PDF)](https://anandi-mahure.netlify.app/assets/Anandi-Mahure-CV.pdf)** | **[LinkedIn](https://www.linkedin.com/in/anandi-mahure/)** | **[Email](mailto:anandi.mahure27@gmail.com)**

## Start here: [insurance claims lakehouse](https://github.com/anandi-mahure/insurance-claims-lakehouse)

The paid claims total was only 0.3% out, so it looked fine. But 45 of the claims behind it were missed or wrongly counted. This pipeline finds them.

```mermaid
flowchart LR
    A["Raw files<br/>3,114 claims"] --> B["Silver<br/>3,002, one row each"]
    B --> C{"Quality gate"}
    C -->|"2,887 trusted"| D["Gold<br/>dbt star schema"]
    C -->|"115 held back"| Q["Quarantine<br/>each with a reason"]
    D --> E["AI analyst<br/>19 of 20 right"]
```

- **Runs for real:** one Databricks job, raw files to gold tables, in under four minutes. Row counts match the local run exactly.
- **Safe to re-run:** a Delta MERGE never lets an older record overwrite a newer one, and loading the same file twice changes nothing.
- **Tested:** 49 code tests and 21 data tests, on every push.
- **AI that is measured:** it picks from approved metrics and never writes SQL. On 20 unseen questions it got 19 right; keyword rules got 11.

All data is synthetic, with deliberate defects. [Clean it yourself in the browser](https://anandi-mahure.netlify.app/#demo).

## More work

| Project | The question it answers | Result |
| --- | --- | --- |
| [Retail KPI pipeline](https://github.com/anandi-mahure/retail-kpi-analytics) | Which week of stock loss should a store manager worry about? | Star schema over 715,536 transactions; each store is compared with its own previous 12 weeks |
| [ERP reconciliation](https://github.com/anandi-mahure/erp-reconciliation-pipeline) | Do finance and the general ledger agree? | 987 of 1,000 matched, the other 13 explained, Excel pack for sign-off |
| [Data field notes](https://github.com/anandi-mahure/data-field-notes) | How do you solve common data problems? | Short lessons, each with a dataset, a solution and a test |

## Experience

- **Data Analyst, Tata Consultancy Services.** SQL and Python checks over more than 2 million regulated insurance records a month. Manual reconciliation fell by about 30%, defect tickets after migration by about 40%.
- **Data internships** at Predictea Digital and Tata Motors: customer segmentation, reporting automation, battery test data.
- **MSc Data Science**, University of Bath. **Certified** in dbt Fundamentals, and Neo4j and Generative AI.

**Tools:** SQL, Python, PySpark, Databricks, Delta Lake, dbt, pytest, GitHub Actions, Power BI
