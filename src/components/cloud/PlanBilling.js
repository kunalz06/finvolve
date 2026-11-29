import { ANNUAL_DISCOUNT_PERCENT, planOptions } from "@/lib/server/subscription-plans";
import styles from "./PlanBilling.module.css";

export default function PlanBilling({ tier, billing, onChange, disabled }) {
  const choices = planOptions(tier);
  return (
    <fieldset className={styles.fieldset} disabled={disabled}>
      <legend>{choices[0]?.name} billing period</legend>
      <div className={styles.options}>
        {choices.map(({ billing: id, billingLabel, monthlyAmountINR }) => (
          <label key={id} className={styles.option}>
            <input type="radio" name={`billing-${tier}`} value={id} checked={billing === id} onChange={() => onChange(id)} />
            <span>
              <span>{billingLabel}</span><strong>₹{monthlyAmountINR.toLocaleString("en-IN")}</strong>
              {id === "annual" && <span className="text-primary">Save {ANNUAL_DISCOUNT_PERCENT}%</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
