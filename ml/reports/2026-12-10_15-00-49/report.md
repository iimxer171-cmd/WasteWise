# WasteWise scanner: training report

## Result on the test set (photos the model never saw)

- **Accuracy:** 83.3%
- **Top-3 accuracy:** 97.7% (the right item is among the 3 choices the scanner shows)

### By where the photos came from

- **collected:** 0.0% of 1 test photos
- **trashnet:** 84.8% of 375 test photos
- **web:** 74.0% of 50 test photos

### Photo size doesn't change the answer

Each of 40 test photos was predicted at full, half and quarter size: the answer stayed the
same for **95%** of them (average largest probability change
5.5%). The model judges what is in the photo, not its dimensions.

## Data

```
class                   train   val  test
cardboard                 282    61    60
glass                     426    92    92
metal                     358    77    77
paper                     416    89    89
plastic                   406    87    87
trash                      96    20    21
total                    1984   426   426
```

## Settings

```
{
  "epochs": 15,
  "fine_tune_epochs": 12,
  "fine_tune_layers": 60,
  "batch_size": 32,
  "learning_rate": 0.001,
  "seed": 42,
  "classes": [
    "cardboard",
    "glass",
    "metal",
    "paper",
    "plastic",
    "trash"
  ],
  "dataset": "trashnet",
  "source": "notebook",
  "minutes": 7.0
}
```

## Per-class results

```
              precision    recall  f1-score   support

   cardboard       0.89      0.83      0.86        60
       glass       0.81      0.85      0.83        92
       metal       0.88      0.84      0.86        77
       paper       0.86      0.85      0.86        89
     plastic       0.79      0.80      0.80        87
       trash       0.70      0.76      0.73        21

    accuracy                           0.83       426
   macro avg       0.82      0.82      0.82       426
weighted avg       0.84      0.83      0.83       426

```

![Confusion matrix](confusion_matrix.png)

![Training curves](training_curves.png)

## Mistakes

| Photo | Actual | Predicted | Confidence |
|---|---|---|---|
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic370.jpg | plastic | glass | 72% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash121.jpg | trash | metal | 66% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard144.jpg | cardboard | paper | 99% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard163.jpg | cardboard | paper | 96% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper242.jpg | paper | trash | 80% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0001.jpg | metal | plastic | 49% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic78.jpg | plastic | cardboard | 55% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0078.jpg | plastic | glass | 37% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper113.jpg | paper | plastic | 44% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass344.jpg | glass | plastic | 58% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic481.jpg | plastic | trash | 48% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass99.jpg | glass | plastic | 93% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass25.jpg | glass | plastic | 58% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard195.jpg | cardboard | trash | 39% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0076.jpg | plastic | glass | 80% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0172.jpg | metal | paper | 100% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0191.jpg | plastic | paper | 49% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper334.jpg | paper | trash | 58% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper386.jpg | paper | cardboard | 50% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard99.jpg | cardboard | paper | 85% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper568.jpg | paper | trash | 97% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper181.jpg | paper | cardboard | 58% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal176.jpg | metal | plastic | 72% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass27.jpg | glass | metal | 58% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0143.jpg | plastic | glass | 100% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic6.jpg | plastic | glass | 83% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\glass\glass_0060.jpg | glass | cardboard | 67% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0140.jpg | metal | paper | 91% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass188.jpg | glass | plastic | 94% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash102.jpg | trash | plastic | 71% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass470.jpg | glass | plastic | 78% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass176.jpg | glass | plastic | 99% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0046.jpg | metal | plastic | 99% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0085.jpg | plastic | metal | 54% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash32.jpg | trash | plastic | 54% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard118.jpg | cardboard | paper | 89% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic196.jpg | plastic | glass | 85% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic164.jpg | plastic | glass | 75% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\collected\water-bottle-medium\2026-12-10_confirmed_89c26a30-ce04-462d-9dc3-7ef2b22c3b14.jpg | plastic | glass | 100% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal87.jpg | metal | paper | 50% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard151.jpg | cardboard | metal | 80% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash50.jpg | trash | glass | 40% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic441.jpg | plastic | glass | 89% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0000.jpg | plastic | glass | 65% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass55.jpg | glass | plastic | 95% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal58.jpg | metal | paper | 45% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper3.jpg | paper | plastic | 94% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0184.jpg | metal | glass | 58% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal136.jpg | metal | glass | 48% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard142.jpg | cardboard | paper | 72% |
