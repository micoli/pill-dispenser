dans le cadre de mon projet pill dispenser, je voudrais:

![img.png](full-box.png)
![img_1.png](full-box-45.png)
* 
* creer une application web (surement pwa) en typescript/react, look sympa, architecture moderne, qui servira d'interface pour
    * interagir avec l'esp32 pour stocker et gerer les patients
    * interagir avec l'esp32 pour stocker et gerer les silos et les medicaments contenu dans chaque silo
    * interagir avec l'esp32 pour stocker et gerer les prescriptions, c'est a dire quel patient a besoin de quel medicament et de combien par jour, ainsi que les heures de ces prises de medicaments
    * dans le meilleur des cas, cette interface devra publier des notifications sur les pwa des patients
    * l'api de l'esp32 et l'interface web par defaut, les stores seront des text_sensors que l'on pourra modifier et on y stockera des jsons
* l'appli esp32-s3
    * affichera pour qui sont les medicaments dans le bac receptacle des prescriptions
    * chaque silo ne contient qu'un type de medicament
    * la partie physique est terminé
    * affichera une interface permettant de faire tourner la roue principale pour mettre en avant le silo que l'on veut remplir
    * l'interface sera en lvgl
le fichier [esp-s3-rectangle.yaml](../pill-dispenser.yaml) sera la base du programme s3, aucun squelette pour la partie UI
 
