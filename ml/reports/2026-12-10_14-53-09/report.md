# WasteWise scanner: training report

## Result on the test set (photos the model never saw)

- **Accuracy:** 84.3%
- **Top-3 accuracy:** 97.7% (the right item is among the 3 choices the scanner shows)

### By where the photos came from

- **collected:** 0.0% of 1 test photos
- **trashnet:** 85.3% of 375 test photos
- **web:** 78.0% of 50 test photos

### Photo size doesn't change the answer

Each of 40 test photos was predicted at full, half and quarter size: the answer stayed the
same for **92%** of them (average largest probability change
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
  "fine_tune_epochs": 12,
  "fine_tune_layers": 60,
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
  "resize": "pad",
  "minutes": 6.2
}
```

## Per-class results

```
              precision    recall  f1-score   support

   cardboard       0.91      0.87      0.89        60
       glass       0.82      0.88      0.85        92
       metal       0.90      0.82      0.86        77
       paper       0.85      0.85      0.85        89
     plastic       0.80      0.84      0.82        87
       trash       0.70      0.67      0.68        21

    accuracy                           0.84       426
   macro avg       0.83      0.82      0.83       426
weighted avg       0.84      0.84      0.84       426

```

![Confusion matrix](confusion_matrix.png)

![Training curves](training_curves.png)

## Mistakes

| Photo | Actual | Predicted | Confidence |
|---|---|---|---|
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash121.jpg | trash | metal | 76% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard144.jpg | cardboard | paper | 99% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard163.jpg | cardboard | paper | 96% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper242.jpg | paper | trash | 37% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic78.jpg | plastic | paper | 35% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper113.jpg | paper | plastic | 63% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass344.jpg | glass | plastic | 72% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic481.jpg | plastic | trash | 61% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal370.jpg | metal | glass | 38% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass99.jpg | glass | plastic | 83% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0076.jpg | plastic | glass | 88% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0172.jpg | metal | paper | 100% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper386.jpg | paper | cardboard | 57% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard99.jpg | cardboard | paper | 84% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper568.jpg | paper | trash | 94% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass340.jpg | glass | plastic | 50% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal176.jpg | metal | plastic | 63% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0143.jpg | plastic | glass | 100% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic6.jpg | plastic | glass | 86% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\glass\glass_0060.jpg | glass | cardboard | 42% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0140.jpg | metal | paper | 72% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass188.jpg | glass | plastic | 87% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash102.jpg | trash | plastic | 86% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass176.jpg | glass | plastic | 98% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash59.jpg | trash | paper | 53% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash73.jpg | trash | paper | 55% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0046.jpg | metal | plastic | 100% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0085.jpg | plastic | metal | 91% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal209.jpg | metal | plastic | 45% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash32.jpg | trash | plastic | 63% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard118.jpg | cardboard | paper | 70% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic196.jpg | plastic | glass | 92% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic164.jpg | plastic | glass | 91% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper200.jpg | paper | trash | 41% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\collected\water-bottle-medium\2026-12-10_confirmed_89c26a30-ce04-462d-9dc3-7ef2b22c3b14.jpg | plastic | glass | 100% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal87.jpg | metal | paper | 73% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard151.jpg | cardboard | metal | 90% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash50.jpg | trash | glass | 55% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic441.jpg | plastic | glass | 86% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0000.jpg | plastic | glass | 95% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper251.jpg | paper | plastic | 41% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass55.jpg | glass | plastic | 96% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal58.jpg | metal | paper | 40% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal264.jpg | metal | glass | 48% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper3.jpg | paper | plastic | 93% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper230.jpg | paper | cardboard | 53% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0184.jpg | metal | glass | 58% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal136.jpg | metal | glass | 44% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard142.jpg | cardboard | paper | 66% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper588.jpg | paper | trash | 58% |
