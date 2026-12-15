# WasteWise scanner: training report

## Result on the test set (photos the model never saw)

- **Accuracy:** 83.6%
- **Top-3 accuracy:** 98.6% (the right item is among the 3 choices the scanner shows)

### By where the photos came from

- **collected:** 0.0% of 1 test photos
- **trashnet:** 84.8% of 375 test photos
- **web:** 76.0% of 50 test photos

### Photo size doesn't change the answer

Each of 40 test photos was predicted at full, half and quarter size: the answer stayed the
same for **98%** of them (average largest probability change
4.1%). The model judges what is in the photo, not its dimensions.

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
  "data": [
    "C:\\Users\\pc\\Desktop\\WasteWise\\ml\\dataset\\trashnet",
    "C:\\Users\\pc\\Desktop\\WasteWise\\ml\\dataset\\web"
  ],
  "no_collected": false,
  "include_ai_labelled": false,
  "classes": [
    "cardboard",
    "glass",
    "metal",
    "paper",
    "plastic",
    "trash"
  ],
  "trashnet": true,
  "export_to": "C:\\Users\\pc\\Desktop\\WasteWise\\backend\\ai-models\\wastewise_classifier",
  "no_export": true,
  "resize": "squash",
  "minutes": 6.2
}
```

## Per-class results

```
              precision    recall  f1-score   support

   cardboard       0.87      0.87      0.87        60
       glass       0.82      0.82      0.82        92
       metal       0.86      0.84      0.85        77
       paper       0.88      0.83      0.86        89
     plastic       0.84      0.83      0.83        87
       trash       0.64      0.86      0.73        21

    accuracy                           0.84       426
   macro avg       0.82      0.84      0.83       426
weighted avg       0.84      0.84      0.84       426

```

![Confusion matrix](confusion_matrix.png)

![Training curves](training_curves.png)

## Mistakes

| Photo | Actual | Predicted | Confidence |
|---|---|---|---|
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic370.jpg | plastic | glass | 66% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash121.jpg | trash | metal | 38% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard144.jpg | cardboard | paper | 99% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal160.jpg | metal | glass | 67% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\glass\glass_0125.jpg | glass | metal | 71% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard163.jpg | cardboard | paper | 96% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper242.jpg | paper | trash | 94% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0001.jpg | metal | cardboard | 44% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic78.jpg | plastic | paper | 64% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass344.jpg | glass | plastic | 82% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic481.jpg | plastic | trash | 46% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal370.jpg | metal | glass | 53% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass99.jpg | glass | plastic | 96% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0173.jpg | metal | cardboard | 61% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard195.jpg | cardboard | paper | 50% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0172.jpg | metal | paper | 100% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper334.jpg | paper | trash | 97% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\glass\plastic_0047.jpg | glass | plastic | 93% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic327.jpg | plastic | glass | 50% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard99.jpg | cardboard | paper | 80% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper568.jpg | paper | trash | 99% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0143.jpg | plastic | glass | 98% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic6.jpg | plastic | glass | 72% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\glass\glass_0060.jpg | glass | cardboard | 89% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass188.jpg | glass | plastic | 69% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass470.jpg | glass | plastic | 60% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass176.jpg | glass | plastic | 97% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash59.jpg | trash | paper | 72% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0046.jpg | metal | plastic | 97% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0085.jpg | plastic | metal | 75% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal209.jpg | metal | trash | 71% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic196.jpg | plastic | glass | 87% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic164.jpg | plastic | glass | 71% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper200.jpg | paper | trash | 76% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic174.jpg | plastic | glass | 69% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\collected\water-bottle-medium\2026-12-10_confirmed_89c26a30-ce04-462d-9dc3-7ef2b22c3b14.jpg | plastic | glass | 90% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard151.jpg | cardboard | metal | 51% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass400.jpg | glass | metal | 84% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic441.jpg | plastic | glass | 92% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper251.jpg | paper | trash | 71% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal132.jpg | metal | glass | 67% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass55.jpg | glass | plastic | 94% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper172.jpg | paper | cardboard | 57% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass348.jpg | glass | plastic | 46% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper3.jpg | paper | plastic | 92% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper230.jpg | paper | cardboard | 81% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0184.jpg | metal | glass | 72% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper409.jpg | paper | cardboard | 85% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass483.jpg | glass | plastic | 63% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard142.jpg | cardboard | paper | 77% |
