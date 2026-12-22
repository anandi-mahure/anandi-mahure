// Each decision can be switched to the version that goes wrong.
{
  const spike = window.STOCK.findIndex(w => w[0] === 2024 && w[1] === 20);
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  const loss = window.STOCK.map(w => w[2]), now = loss[spike];
  const before = avg(loss.slice(spike - 12, spike)), including = avg(loss.slice(spike - 12, spike + 1));
  const gbp = n => "£" + Math.round(n).toLocaleString("en-GB");

  // right and wrong: [code, rows of [text, value, bad], result]
  const demos = {
    rank: [
      ['F.row_number().over(window)', [["CL0000042, 10:15", "1"], ["CL0000042, 10:15", "2", 1]], "1 row kept"],
      ['F.rank().over(window)', [["CL0000042, 10:15", "1"], ["CL0000042, 10:15", "1"]], "2 rows kept, claim counted twice"]],
    join: [
      ['policies.select("policy_id").distinct()', [["Claim £500, policy P7", "£500"]], "Total £500"],
      ['claims.join(policies, "policy_id")', [["Claim £500, policy P7, version 1", "£500"], ["Claim £500, policy P7, version 2", "£500", 1]], "Total £1,000"]],
    date: [
      ['F.try_to_timestamp(col, fmt).cast("date")', [["2026-03-14", "14 Mar 2026"], ["31/02/2026", "null, flagged", 1], ["2026-04-02", "2 Apr 2026"]], "3 rows loaded, 1 flagged"],
      ['F.to_date(col, fmt)', [["2026-03-14", "14 Mar 2026"], ["31/02/2026", "error", 1], ["2026-04-02", "never reached", 1]], "Load stopped"]],
    money: [
      ['col("claim_amount").cast("decimal(12,2)")', [["£0.10 + £0.20", "0.30"]], "Equal to 0.30"],
      ['col("claim_amount").cast("double")', [["£0.10 + £0.20", String(0.1 + 0.2), 1]], "Not equal to 0.30"]],
    window: [
      ['ROWS BETWEEN 12 PRECEDING AND 1 PRECEDING', [["Usual week", gbp(before)], ["This week", gbp(now), 1]], (now / before).toFixed(1) + " times the usual"],
      ['ROWS BETWEEN 12 PRECEDING AND CURRENT ROW', [["Usual week", gbp(including)], ["This week", gbp(now), 1]], (now / including).toFixed(1) + " times, so it looks smaller"]],
    append: [
      ['df.write.format("delta").mode("overwrite")', [["First run", "2,946"], ["Second run", "2,946"]], "Same 2,946 claims"],
      ['df.write.format("delta").mode("append")', [["First run", "2,946"], ["Second run", "5,892", 1]], "Every claim doubled"]]
  };

  const colour = (code, text) => {
    code.replaceChildren(...text.split(/("[^"]*"|\b\d+\b|\b[a-z_]+(?=\()|\b[A-Z]{2,}\b)/).filter(Boolean).map(part => {
      const kind = part[0] === '"' ? "str" : /^\d+$/.test(part) ? "num" : /^[A-Z]{2,}$/.test(part) ? "kw" : /^[a-z_]+$/.test(part) ? "fn" : "";
      const e = document.createElement("span");
      if (kind) e.className = kind;
      e.textContent = part;
      return e;
    }));
  };
  document.querySelectorAll("#lines code > span").forEach(l => {
    const note = l.querySelector("i"), text = l.firstChild.textContent, code = document.createElement("span");
    colour(code, text);
    l.replaceChildren(code, note);
  });

  for (const card of document.querySelectorAll("[data-demo]")) {
    const pair = demos[card.dataset.demo], code = card.querySelector("pre code");
    const out = document.createElement("div"), button = document.createElement("button");
    out.className = "result-box"; out.setAttribute("aria-live", "polite");
    button.type = "button"; button.className = "flip";
    card.querySelector("pre").after(out);
    card.append(button);
    let bad = 0;
    const show = () => {
      const [text, rows, result] = pair[bad];
      colour(code, text);
      card.classList.toggle("bad", !!bad);
      out.replaceChildren(...rows.map(([a, b, flag], n) => {
        const row = document.createElement("p"), v = document.createElement("span");
        row.style.setProperty("--n", n);
        if (flag) row.className = "flag";
        v.textContent = b;
        row.append(a, v);
        return row;
      }));
      const r = document.createElement("strong");
      r.textContent = result; r.style.setProperty("--n", rows.length);
      out.append(r);
      button.textContent = bad ? "Put it right" : "Show what goes wrong";
    };
    button.addEventListener("click", () => { bad = 1 - bad; out.classList.add("live"); show(); });
    show();
  }
}
