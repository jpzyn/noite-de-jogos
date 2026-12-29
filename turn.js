/* Servidor reserva (TURN) próprio da Sala online.
   Ele repassa os dados quando os aparelhos não conseguem se ligar direto (roteador que bloqueia, 4G...).
   Preencha com os dados do painel do serviço (ExpressTURN, Metered...). Vazio = usa os servidores gratuitos do PeerJS.
   Exemplo: window.NJ_TURN=[{urls:['turn:servidor.exemplo.com:3478','turn:servidor.exemplo.com:3478?transport=tcp'],username:'usuario',credential:'senha'}]; */
window.NJ_TURN=[];
