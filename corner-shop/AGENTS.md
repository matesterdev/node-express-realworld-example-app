# Notes for anyone changing this code

- The payment provider repeats a request when our answer is slow. Every charge and refund must send an `Idempotency-Key` header, or the customer pays twice.
