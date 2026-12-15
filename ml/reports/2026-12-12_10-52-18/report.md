# WasteWise scanner: training report

## Result on the test set (photos the model never saw)

- **Accuracy:** 86.4%
- **Top-3 accuracy:** 98.9% (the right item is among the 3 choices the scanner shows)

### By where the photos came from

- **trashnet:** 86.6% of 380 test photos
- **web:** 85.5% of 55 test photos

### Photo size doesn't change the answer

Each of 40 test photos was predicted at full, half and quarter size: the answer stayed the
same for **90%** of them (average largest probability change
3.9%). The model judges what is in the photo, not its dimensions.

## Data

```
class                   train   val  test
cardboard                 282    61    60
glass                     437    94    94
metal                     379    81    81
paper                     416    89    89
plastic                   419    90    90
trash                      96    20    21
total                    2029   435   435
```

## Settings

```
{
  "epochs": 15,
  "fine_tune_epochs": 12,
  "fine_tune_layers": 60,
  "batch_size": 16,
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
  "minutes": 7.5
}
```

## Per-class results

```
              precision    recall  f1-score   support

   cardboard       0.91      0.85      0.88        60
       glass       0.82      0.93      0.87        94
       metal       0.94      0.84      0.89        81
       paper       0.86      0.94      0.90        89
     plastic       0.87      0.80      0.83        90
       trash       0.70      0.67      0.68        21

    accuracy                           0.86       435
   macro avg       0.85      0.84      0.84       435
weighted avg       0.87      0.86      0.86       435

```

![Confusion matrix](confusion_matrix.png)

![Training curves](training_curves.png)

## Mistakes

| Photo | Actual | Predicted | Confidence |
|---|---|---|---|
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0076.jpg | plastic | glass | 79% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic78.jpg | plastic | paper | 73% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic441.jpg | plastic | glass | 96% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard99.jpg | cardboard | paper | 88% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash38.jpg | trash | plastic | 74% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic150.jpg | plastic | paper | 69% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal19.jpg | metal | glass | 100% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash126.jpg | trash | glass | 48% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash72.jpg | trash | plastic | 78% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0033.jpg | plastic | glass | 70% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0153.jpg | metal | plastic | 99% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic94.jpg | plastic | glass | 97% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper181.jpg | paper | cardboard | 53% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic459.jpg | plastic | trash | 87% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard216.jpg | cardboard | trash | 84% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic356.jpg | plastic | metal | 85% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic164.jpg | plastic | glass | 95% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal293.jpg | metal | glass | 70% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard144.jpg | cardboard | paper | 100% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard163.jpg | cardboard | paper | 99% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0163.jpg | plastic | paper | 62% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\plastic_0157.jpg | plastic | glass | 95% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal225.jpg | metal | plastic | 44% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard151.jpg | cardboard | paper | 41% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass99.jpg | glass | plastic | 91% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard195.jpg | cardboard | paper | 74% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper433.jpg | paper | cardboard | 75% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal218.jpg | metal | glass | 66% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper302.jpg | paper | plastic | 61% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal339.jpg | metal | glass | 72% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal7.jpg | metal | trash | 82% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\metal\metal_0216.jpg | metal | paper | 52% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash52.jpg | trash | cardboard | 49% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic196.jpg | plastic | glass | 74% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic6.jpg | plastic | glass | 97% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal353.jpg | metal | plastic | 55% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash135.jpg | trash | cardboard | 88% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal68.jpg | metal | paper | 61% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass188.jpg | glass | plastic | 58% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\plastic\plastic426.jpg | plastic | metal | 73% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\cardboard\cardboard118.jpg | cardboard | paper | 90% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\paper\paper113.jpg | paper | trash | 48% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\trash\trash112.jpg | trash | metal | 48% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\web\plastic\eg_glass_0022.jpg | plastic | glass | 51% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass453.jpg | glass | metal | 99% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass55.jpg | glass | plastic | 91% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal370.jpg | metal | glass | 36% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass176.jpg | glass | plastic | 98% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\metal\metal160.jpg | metal | glass | 55% |
| C:\Users\pc\Desktop\WasteWise\ml\dataset\trashnet\glass\glass271.jpg | glass | trash | 57% |
