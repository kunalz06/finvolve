import { STARTER_BILLING_OPTIONS } from "@/lib/server/subscription-plans";
import styles from "./StarterBilling.module.css";

export default function StarterBilling({ billing, onChange, disabled }) {
  return (
    <fieldset className={styles.fieldset} disabled={disabled}>
      <legend>Starter billing period</legend>
      <div className={styles.options}>
        {STARTER_BILLING_OPTIONS.map(({ id, label, amountINR }) => (
          <label key={id} className={styles.option}>
            <input type="radio" name="starter-billing" value={id} checked={billing === id} onChange={() => onChange(id)} />
            <span><span>{label}</span><strong>₹{amountINR.toLocaleString("en-IN")}</strong></span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
