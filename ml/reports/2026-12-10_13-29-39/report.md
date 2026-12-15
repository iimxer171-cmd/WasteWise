# WasteWise scanner: training report

## Result on the test set (photos the model never saw)

- **Accuracy:** 88.7%
- **Top-3 accuracy:** 98.4% (the right item is among the 3 choices the scanner shows)

## Data

```
class                   train   val  test
cardboard                 282    60    61
glass                     351    75    75
metal                     286    62    62
paper                     416    89    89
plastic                   338    72    72
trash                      95    21    21
total                    1768   379   380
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
  "minutes": 5.1
}
```

## Per-class results

```
              precision    recall  f1-score   support

   cardboard       0.95      0.89      0.92        61
       glass       0.87      0.96      0.91        75
       metal       0.89      0.89      0.89        62
       paper       0.90      0.94      0.92        89
     plastic       0.88      0.81      0.84        72
       trash       0.74      0.67      0.70        21

    accuracy                           0.89       380
   macro avg       0.87      0.86      0.86       380
weighted avg       0.89      0.89      0.89       380

```

![Confusion matrix](confusion_matrix.png)

![Training curves](training_curves.png)

## Mistakes

| Photo | Actual | Predicted | Confidence |
|---|---|---|---|
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard99.jpg | cardboard | paper | 64% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass141.jpg | glass | metal | 88% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal69.jpg | metal | glass | 50% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic177.jpg | plastic | glass | 63% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard151.jpg | cardboard | metal | 59% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic418.jpg | plastic | metal | 38% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic195.jpg | plastic | paper | 94% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper55.jpg | paper | plastic | 39% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass412.jpg | glass | plastic | 87% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper171.jpg | paper | plastic | 75% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard144.jpg | cardboard | paper | 99% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic170.jpg | plastic | glass | 40% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic4.jpg | plastic | trash | 42% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass176.jpg | glass | plastic | 86% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic1.jpg | plastic | glass | 47% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic454.jpg | plastic | metal | 63% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic199.jpg | plastic | metal | 52% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper508.jpg | paper | cardboard | 62% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard195.jpg | cardboard | trash | 47% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard163.jpg | cardboard | paper | 98% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard216.jpg | cardboard | trash | 77% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash107.jpg | trash | plastic | 58% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper120.jpg | paper | plastic | 66% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash102.jpg | trash | plastic | 45% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal154.jpg | metal | trash | 43% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic385.jpg | plastic | glass | 61% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic357.jpg | plastic | glass | 42% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash47.jpg | trash | paper | 72% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal385.jpg | metal | plastic | 53% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal183.jpg | metal | glass | 67% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal173.jpg | metal | glass | 66% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic465.jpg | plastic | trash | 74% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic123.jpg | plastic | metal | 71% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash104.jpg | trash | paper | 43% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash123.jpg | trash | cardboard | 39% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash5.jpg | trash | paper | 75% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper425.jpg | paper | cardboard | 80% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal58.jpg | metal | paper | 48% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal277.jpg | metal | glass | 64% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic107.jpg | plastic | glass | 67% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard41.jpg | cardboard | paper | 99% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash62.jpg | trash | metal | 73% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic441.jpg | plastic | glass | 80% |
