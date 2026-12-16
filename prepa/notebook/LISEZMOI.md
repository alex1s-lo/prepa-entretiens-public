# Entraînement au notebook du test QRT (données fictives)

Patients **inventés**, générés par `prepa/notebook.py` : aucune donnée réelle.

- `train.csv` : 900 patients, colonnes `p_id, age, gender, cholesterol, test1 … test5` et la cible `target`
  (1 = maladie rénale chronique, 0 = non).
- `test.csv` : 300 patients, mêmes colonnes sans `target`.
- `exemple_soumission.csv` : le format attendu (colonnes `id,target`, une ligne par patient du test).

Consigne (à faire en 90 minutes, chronomètre lancé) : nettoyer les données, entraîner un modèle, prédire `target`
pour le test et écrire `submission.csv`. Métrique : **F1** sur la classe 1. Rends aussi un notebook lisible
(quelques phrases de Markdown : ce que tu as nettoyé, le modèle, le score de validation croisée).

Pièges à repérer : valeurs manquantes (vides et `NaN`), nombres écrits en lettres, catégories incohérentes, espaces
parasites, et une colonne qui ne doit pas servir à prédire. Pour noter ta soumission : page « Test QRT » de la prépa,
section « Notebook », dépose ton `submission.csv`.
