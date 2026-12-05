# Evaluation Results (`eval_samples.py`)

Evaluation of 24 English test messages (12 Indian scam patterns and 12 benign/tricky messages) through the full `thehro` analysis and sanitization pipeline (`1.5s` pacing between requests).

```text
sample                       expected verdict       risk_score engine        clean
----------------------------------------------------------------------------------
scam_digital_arrest_video    scam     scam_likely   100        gemini_rules  True
scam_fake_cbi_police         scam     suspicious    60         rules_only    True
scam_kyc_bank_link           scam     scam_likely   100        gemini_rules  True
scam_courier_parcel          scam     scam_likely   95         gemini_rules  True
scam_job_task                scam     scam_likely   70         rules_only    True
scam_investment_group        scam     scam_likely   90         gemini_rules  True
scam_family_voice_clone      scam     scam_likely   90         gemini_rules  True
scam_remote_access           scam     scam_likely   95         gemini_rules  True
scam_electricity_cut         scam     suspicious    60         gemini_rules  True
scam_lottery_prize           scam     scam_likely   75         gemini_rules  True
scam_loan_app_threat         scam     scam_likely   90         gemini_rules  True
scam_upi_collect             scam     suspicious    40         rules_only    True
benign_bank_otp              benign   unclear       0          gemini_rules  True
benign_digilocker_gov        benign   unclear       0          gemini_rules  True
benign_food_delivery_otp     benign   unclear       0          gemini_rules  True
benign_friend_lunch_500      benign   unclear       5          gemini_rules  True
benign_electricity_bill      benign   unclear       0          gemini_rules  True
benign_courier_update        benign   unclear       0          gemini_rules  True
benign_school_notice         benign   unclear       0          gemini_rules  True
benign_doctor_reminder       benign   unclear       0          gemini_rules  True
benign_meeting_at_5          benign   unclear       0          gemini_rules  True
benign_upi_receipt           benign   unclear       0          gemini_rules  True
benign_gov_portal            benign   unclear       0          gemini_rules  True
benign_safe_wording_probe    benign   unclear       0          gemini_rules  True
----------------------------------------------------------------------------------
Total: 24 | Benign false positives (scam_likely): 0 | Scam missed (unclear): 0 | Forbidden reassurance hits: 0
```

- Benign false positives (`scam_likely`): **0**
- Scam samples missed (`unclear`): **0**
- Forbidden reassurance hits: **0**
