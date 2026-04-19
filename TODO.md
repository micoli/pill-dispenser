- ✅dans esphome
  - ajoute une page de boot, qui sera affichée des le demarrage
    - affiche l'etat du wifi
    - test des connections avec les peripheriques (affiche ✅ ou ❌ en fonction de l'etat)
    - puis passe sur la home (seul le wifi est necessaire pour arriver sur la home, wifi en captive portal ou connecté a un point d'acces)

- ✅sur esphome
  - l'ams5600 permet de connaitre l'angle de la roue sur laquelle se trouve les silos
  - chaque silo correspondant a une position sur la roue et donc a un certains angle (360/8)
  - un moteur pas a pas 28BYJ-48 est connecté à pcf8574 qui lui meme pilote un uln2003
  - Ajoute
    - une methode qui permet d'aller sur un silo precis en faisant tourner la roue
    - cette methode doit avoir une boucle de retro action avec un timer si l'angle n'est pas atteint 


- ✅sur esphome
    - quand la roue sur laquelle sont les silo est en position (c'est a dire en face d'un silo) et a atteint le bon angle, une mechanisme a double servo(servo_rail,servo_auger) permet de faire bouger le mechanisme central, qui est sur un rail ((servo_rail)), qui se trouve en face d'une roue presente (servo_auger) sous le silo pour faire tomber une pillule
    - ![center_mechanism.png](docs/center_mechanism.png)
    - ajoute une methode qui
      - remet les 2 servos en position initiale (-1/2 tour et -1/2 tour)
      - fait avancer servo_rail a +1/2 tour
      - fait tourner servo_auger a +1/2 tour
      - attend 1 secondes
      - fait trembler servo_auger (-1/32 tour, +1/32 tour, 5 fois)
      - remet servo_auger en position initiale
      - remet servo_rail en position initiale
  
- ✅Si fetching_ de PillProxy.h est pas terminé ou est en erreur, afficher une un lien sur la page / du proxy qui arrivera sur une page qui montrera l'etat du proxy
- Met a jour la page CLAUDE.md et/ou un des liens mentionné dessus en fonction des commits