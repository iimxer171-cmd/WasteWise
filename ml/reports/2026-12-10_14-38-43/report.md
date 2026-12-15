# WasteWise scanner: training report

## Result on the test set (photos the model never saw)

- **Accuracy:** 81.5%
- **Top-3 accuracy:** 98.1% (the right item is among the 3 choices the scanner shows)

### By where the photos came from

- **collected:** 0.0% of 1 test photos
- **trashnet:** 82.9% of 375 test photos
- **web:** 72.0% of 50 test photos

### Photo size doesn't change the answer

Each of 40 test photos was predicted at full, half and quarter size: the answer stayed the
same for **90%** of them (average largest probability change
5.2%). The model judges what is in the photo, not its dimensions.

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
  "fine_tune_epochs": 8,
  "fine_tune_layers": 30,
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
  "minutes": 6.1
}
```

## Per-class results

```
              precision    recall  f1-score   support

   cardboard       0.83      0.88      0.85        60
       glass       0.81      0.78      0.80        92
       metal       0.85      0.82      0.83        77
       paper       0.84      0.84      0.84        89
     plastic       0.78      0.79      0.79        87
       trash       0.68      0.71      0.70        21

    accuracy                           0.81       426
   macro avg       0.80      0.81      0.80       426
weighted avg       0.82      0.81      0.81       426

```

![Confusion matrix](confusion_matrix.png)

![Training curves](training_curves.png)

## Mistakes

| Photo | Actual | Predicted | Confidence |
|---|---|---|---|
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic370.jpg | plastic | glass | 60% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic121.jpg | plastic | glass | 53% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash121.jpg | trash | metal | 52% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper30.jpg | paper | cardboard | 52% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard144.jpg | cardboard | paper | 99% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard163.jpg | cardboard | paper | 92% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper242.jpg | paper | trash | 48% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic78.jpg | plastic | cardboard | 70% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0078.jpg | plastic | glass | 41% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper113.jpg | paper | trash | 49% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass344.jpg | glass | plastic | 85% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic481.jpg | plastic | cardboard | 35% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal370.jpg | metal | paper | 37% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass99.jpg | glass | plastic | 88% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass25.jpg | glass | plastic | 51% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0173.jpg | metal | cardboard | 34% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0076.jpg | plastic | glass | 73% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0172.jpg | metal | paper | 100% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper334.jpg | paper | trash | 45% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass269.jpg | glass | plastic | 58% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper386.jpg | paper | cardboard | 81% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard99.jpg | cardboard | paper | 62% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper568.jpg | paper | trash | 89% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper181.jpg | paper | cardboard | 82% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal176.jpg | metal | plastic | 66% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0143.jpg | plastic | glass | 99% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic6.jpg | plastic | glass | 85% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\glass\glass_0060.jpg | glass | cardboard | 95% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0140.jpg | metal | paper | 95% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass188.jpg | glass | plastic | 94% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash102.jpg | trash | plastic | 80% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass470.jpg | glass | plastic | 70% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass176.jpg | glass | plastic | 99% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash59.jpg | trash | paper | 42% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass477.jpg | glass | metal | 45% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0046.jpg | metal | plastic | 98% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0085.jpg | plastic | metal | 80% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal209.jpg | metal | trash | 39% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash32.jpg | trash | paper | 40% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass294.jpg | glass | metal | 72% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard118.jpg | cardboard | paper | 52% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic196.jpg | plastic | glass | 64% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic164.jpg | plastic | glass | 80% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\collected\water-bottle-medium\2026-12-10_confirmed_89c26a30-ce04-462d-9dc3-7ef2b22c3b14.jpg | plastic | glass | 99% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal87.jpg | metal | paper | 35% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard151.jpg | cardboard | metal | 65% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash50.jpg | trash | metal | 39% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic441.jpg | plastic | glass | 96% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0000.jpg | plastic | glass | 61% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass137.jpg | glass | plastic | 69% |
