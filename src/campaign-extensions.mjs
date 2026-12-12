// Tactical interludes for Normal: one familiar threat, then a second group
// that asks for a different counter or an explicit choice of route.
const T=0, R=1, B=2, E=4, A=5, S=6, C=7;
const pack=(lane,gap,spacing,types)=>types.map((type,i)=>[type,i===0?gap:spacing,lane]);
const wave=(name,note,...packs)=>[name,note,packs.flat()];
export const campaignExtensions=[
 [wave('Escolta del puente','Un Escudero cubre la columna. Céntrate en romper su protección antes de los exploradores.',pack(0,.55,.46,[S,T,T,T,T,T,B,T,T]),pack(0,2.75,.58,[C,R,R,R,T,T,R])),
  wave('Sombra sobre el río','Avispas sobre el puente y blindados por tierra. Combina Guardia con Tesla.',pack(0,.45,.54,[B,T,A,T,A,T,B,T,A]),pack(0,2.35,.49,[S,T,R,T,R,R,A,B]))],
 [wave('Señuelo en la ladera','Los exploradores del oeste cubren un convoy pesado que entra por la derecha.',pack(0,.39,.48,[R,T,R,R,C,T,R]),pack(1,2.15,.61,[B,S,T,T,B,T,T,B]),pack(0,1.15,.38,[R,T,R,T]))],
 [wave('Sombra en el atajo','La escolta por el atajo compite con las Avispas sobre la serpentina. No gastes todo en un solo lado.',pack(1,.53,.42,[S,T,T,B,T,C,R,T,T,R]),pack(0,1.72,.44,[A,T,A,B,A,T,R,T]),pack(1,.95,.43,[R,B,T,C,T,R]))],
 [wave('A contramarea','La compuerta queda cerrada. Los exploradores del oeste intentan llegar antes que el blindaje del este.',pack(0,.42,.42,[R,T,C,T,R,R]),pack(1,1.95,.61,[B,S,T,T,B,T,T,E]),pack(0,.92,.45,[T,R,T,R,T])),
  wave('Muelle en alerta','La compuerta abre para la infantería. Responde al blindaje del oeste sin descuidar el centro.',pack(2,.52,.39,[T,T,R,T,T,R,C,R]),pack(0,1.82,.68,[B,B,S,T,B,T,E]),pack(2,.85,.46,[R,T,C,T,R])),
  wave('Repliegue al dique','La compuerta se cierra; aparecen Avispas en los dos extremos. La esclusa solo frena a los de tierra.',pack(1,.46,.51,[A,T,A,T,R,B,R]),pack(0,1.56,.43,[S,T,A,T,A,C,T,B]),pack(1,1.15,.42,[R,T,A,R]))],
 [wave('Bobinas al rojo','La vía del oeste lleva coraza; la derecha, exploradores. Prepara una respuesta distinta en cada vía.',pack(0,.48,.62,[S,T,B,T,B,T,B,E]),pack(1,1.8,.41,[C,R,T,R,T,R,T,C,R]),pack(0,1.04,.53,[S,T,B,T])),
  wave('Pórtico abierto','Avispas a la izquierda y blindados a la derecha. Reserva la prensa para la columna de tierra.',pack(0,.42,.48,[A,T,A,T,R,A,T,A]),pack(1,1.48,.57,[B,S,T,B,T,B,T,E,B]),pack(0,1.25,.42,[C,T,A,R,T,R]))],
 [wave('Cambio de agujas','El andén este recibe una avanzadilla; el oeste recibe los blindados. Tienes una sola barrera.',pack(1,.45,.42,[R,T,R,C,T,R,R]),pack(0,1.65,.63,[B,S,T,T,B,T,E,B]),pack(1,1.21,.45,[R,T,C,R,T])),
  wave('Convoy nocturno','La escolta por el este protege la artillería. Las Avispas recorren el oeste por encima de su barrera.',pack(1,.64,.54,[S,B,T,B,T,B,T,E,T]),pack(0,1.5,.43,[A,T,A,R,T,A,C,A]),pack(1,1.25,.55,[R,T,B,T,B,T])),
  wave('El último cruce de vías','Las columnas pesadas llegan desfasadas. Prepara Tesla en la vía que no vayas a cerrar.',pack(0,.48,.61,[S,T,B,B,T,B,T,E]),pack(1,1.48,.52,[R,C,R,B,R,B,T,B,T]),pack(0,1.3,.44,[R,T,R,C,T,A,T]))],
 [wave('Polvo en las cornisas','Las cornisas llevan grupos ligeros; los blindados bajan por la garganta. No gastes el derrumbe demasiado pronto.',pack(0,.43,.43,[T,T,S,T,T,C,R]),pack(1,1.9,.62,[B,S,T,B,T,B,E]),pack(2,.94,.45,[R,T,R,C,T,R,R])),
  wave('Ecos en el cielo','Avispas sobre las dos cornisas mientras la garganta trae una escolta blindada.',pack(2,.51,.41,[A,T,A,T,R,A,C,A]),pack(1,1.75,.61,[B,S,T,B,T,B,T,E]),pack(0,1.11,.42,[A,R,T,A,T,R])),
  wave('Columna entre peñascos','La garganta recibe la primera ráfaga. Después llega el blindaje por los flancos.',pack(1,.46,.42,[R,R,C,S,T,T,R,C]),pack(0,1.8,.57,[B,S,T,B,T,E,B]),pack(2,1.25,.53,[B,R,T,B,C,T,E]))],
 [wave('Motores en los hangares','La pista recibe un señuelo. Los motores toman velocidad por un hangar; la coraza entra por el otro.',pack(1,.42,.42,[T,T,R,T,R]),pack(2,1.71,.48,[C,R,T,R,C,T,R]),pack(0,1.38,.60,[S,B,T,B,T,B,T,E])),
  wave('Cielo sobre la pista','Las Avispas cruzan sobre la barricada. Guarda una línea antiaérea antes del ataque terrestre.',pack(1,.48,.41,[A,T,A,A,T,B,A,T]),pack(2,1.51,.52,[S,B,T,T,B,T,E,B]),pack(0,1.22,.45,[A,R,C,T,A,R,R]))],
 [wave('Sirena del rompeolas','Los exploradores acortan camino por el rompeolas; los blindados dan el rodeo de la dársena.',pack(0,.48,.61,[S,T,B,T,B,T,B,E]),pack(1,1.68,.43,[C,R,R,T,R,C,T,R]),pack(0,1.19,.51,[T,B,T,B,T])),
  wave('Luces en la bruma','Avispas por el rompeolas y escolta terrestre por la dársena. Reserva uno de los mecanismos para cuando coincidan.',pack(1,.42,.46,[A,T,A,R,A,C,A,T]),pack(0,1.65,.53,[B,S,T,B,T,B,T,E]),pack(1,1.2,.49,[A,R,B,T,R,C,R]))],
];
