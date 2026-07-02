# Grill Session: Sistema de pontos e streaks

Contexto: app de habit tracking em TypeScript (`src/habit.ts`), atualmente só tem `createHabit`, `listHabits`, `markDone`, `getCompletions`. Feature a implementar: pontos por completar hábitos + rastreamento de streak (dias consecutivos).

## Pergunta 1
**Agente:** Pontos primeiro: cada `markDone` vale um valor fixo de pontos (ex: 10 por completar qualquer hábito), ou o valor pode variar por hábito (ex: hábitos mais "difíceis" valem mais)? Recomendo começar com valor fixo global — é a versão mais simples que já entrega a mecânica de gamificação sem exigir configuração extra por hábito.

**Iago:** Fixo mesmo, tipo 10 pontos por marcar como feito. Não quero complicar com "dificuldade" de hábito agora.

## Pergunta 2
**Agente:** Os pontos são por-hábito (cada hábito acumula seu próprio total) ou é um total global do usuário somando tudo? Recomendo total global — já que ainda não existe conceito de "usuário" explícito no modelo, um contador global é mais simples e é o que costuma aparecer na tela principal tipo "você tem X pontos".

**Iago:** Total global. É só eu usando o app mesmo, quero ver um número só subindo.

## Pergunta 3
**Agente:** O que conta como "quebrar" o streak de um hábito: perder um único dia sem marcar já zera, ou existe alguma tolerância (ex: 1 dia de folga por semana)? Recomendo zerar no primeiro dia perdido — é a definição clássica de streak (tipo Duolingo) e evita lógica de tolerância que complica bastante o cálculo de datas.

**Iago:** Zera no primeiro dia perdido, sem tolerância. Se é pra criar hábito, quero a pressão de não falhar.

## Pergunta 4
**Agente:** Streak é calculado sob demanda (percorrendo `completions` toda vez que alguém pede o streak de um hábito) ou mantido como campo persistido no `Habit` que é atualizado a cada `markDone`? Recomendo calcular sob demanda por enquanto — com o volume de dados de um app pessoal isso é trivial em performance, e evita ter dois lugares (completions + campo denormalizado) que podem ficar dessincronizados.

**Iago:** Faz sentido, calcula sob demanda. Menos estado pra gerenciar errado.

## Pergunta 5
**Agente:** Marcar o mesmo hábito como feito duas vezes no mesmo dia: deve dar pontos duplicados e criar duas entradas em `completions`, ou `markDone` deve ser idempotente por dia (segunda chamada no mesmo dia não faz nada / não soma pontos de novo)? Recomendo idempotente — impedir múltiplas marcações no mesmo dia evita que um duplo-clique ou um bug de UI infle pontos artificialmente.

**Iago:** Idempotente, sim. Se já marcou hoje, marcar de novo não faz nada (nem soma ponto, nem quebra nada).

## Pergunta 6
**Agente:** Streak conta em relação a dias corridos (calendário) ou dias em que o hábito estava "ativo"/esperado? Ou seja: se eu criar um hábito hoje e marcar hoje, meu streak já é 1, e se eu pular amanhã, streak zera amanhã à meia-noite ou só quando eu abrir o app depois? Recomendo streak em dias corridos de calendário, e o cálculo é sempre "preguiçoso": não existe um job rodando à meia-noite zerando nada — quando você abre o app ou pede o streak, ele simplesmente olha as datas em `completions` e calcula se a sequência até hoje (ou até ontem) está intacta.

**Iago:** Isso, sem job nenhum rodando sozinho. Calcula na hora que alguém pede, olhando as datas. Bem mais simples de implementar e testar.

## Pergunta 7
**Agente:** Se hoje ainda não marquei o hábito como feito, o streak exibido deve considerar "ainda vivo, você tem até o fim do dia" (mostra o streak até ontem) ou já mostrar 0 porque hoje falta? Recomendo mostrar o streak até ontem enquanto o dia de hoje não acabou — ou seja, `getStreak` verifica se o último dia consecutivo é hoje OU ontem; só considera quebrado se o último completion for anterior a ontem. Isso evita punir o usuário injustamente às 9h da manhã antes de ele ter chance de marcar.

**Iago:** Boa, isso é importante mesmo. Não faz sentido mostrar streak zerado de manhã cedo. Vamos com essa regra: último completion hoje ou ontem = streak vivo.

## Pergunta 8
**Agente:** Cada hábito tem seu próprio streak independente (streak de "beber água" separado do streak de "ler"), certo — ou existe também um conceito de "streak geral do usuário" tipo "quantos dias seguidos você completou TODOS os hábitos"? Recomendo só streak por hábito por enquanto — um streak "geral" cruzando todos os hábitos é uma feature bem mais complexa (o que conta como "dia completo" se você tem 3 hábitos e só fez 2?) e não foi pedida.

**Iago:** Só por hábito mesmo. Streak geral cruzando tudo é complicado demais e nem pedi isso, deixa pra depois se algum dia fizer sentido.

## Pergunta 9
**Agente:** Existe multiplicador de pontos por streak longo (ex: streak de 7+ dias dá 1.5x pontos, streak de 30+ dá 2x)? Recomendo não ter multiplicador nesta versão — é uma regra de game design que pode ser adicionada depois sem quebrar nada, e complicaria o cálculo de pontos (que hoje é fixo e simples) acoplando-o à lógica de streak.

**Iago:** Não, sem multiplicador por enquanto. Mantém pontos e streak como coisas calculadas separadamente, só isso já resolve o essencial.

## Pergunta 10
**Agente:** O app deve rastrear o "recorde" (maior streak já alcançado) de cada hábito, separado do streak atual — tipo "streak atual: 3, recorde: 12"? Recomendo sim, calcular também sob demanda (percorrendo todo o histórico de completions e achando a maior sequência consecutiva), sem persistir separado — mesma filosofia da pergunta 4, evita denormalização.

**Iago:** Gosto disso, sim quero ver o recorde. E concordo, calcula sob demanda também, não precisa guardar em campo separado.

## Pergunta 11
**Agente:** Pra achar o "recorde" (maior streak histórico), o algoritmo precisa varrer todas as datas de `completions` ordenadas e achar a maior sequência de dias consecutivos — isso inclui sequências que já foram quebradas no passado, certo (não é só o streak atual)? Recomendo sim — recorde é definido como "a maior sequência consecutiva que já existiu", podendo inclusive ser igual ao streak atual se o streak atual for o maior de todos.

**Iago:** Isso mesmo, recorde é o maior de todos os tempos, mesmo que já tenha quebrado depois. Se o atual superar, o atual vira o novo recorde.

## Pergunta 12
**Agente:** Pontos totais podem ser "perdidos" quando um streak quebra, ou pontos são permanentes (só sobem, nunca descem, independente do que acontece com o streak)? Recomendo pontos permanentes — misturar "perda de pontos" com quebra de streak pune duplamente o usuário pelo mesmo evento (perder o dia já mostra visualmente no streak zerado) e desincentiva sem necessidade.

**Iago:** Permanentes, só sobem. Já dói ver o streak zerar, não precisa também tirar pontos que eu já ganhei.

## Pergunta 13
**Agente:** Sobre a API/assinatura de código: vamos expor uma função `getStreak(habitId: string): number` e `getBestStreak(habitId: string): number` separadas, ou uma função única `getStreakInfo(habitId: string): { current: number; best: number }` que retorna os dois de uma vez (já que ambas percorrem os mesmos dados)? Recomendo a função única `getStreakInfo` — evita percorrer `completions` duas vezes quando o consumidor (ex: a UI) precisa dos dois valores juntos, que é o caso mais comum.

**Iago:** Faz sentido, uma função só `getStreakInfo` retornando os dois. Evita processar a lista duas vezes à toa.

## Pergunta 14
**Agente:** Pontos totais: vamos expor `getTotalPoints(): number` como uma função separada que soma `completions.length * 10` sob demanda, ou vamos adicionar um contador incremental (ex: variável `totalPoints` que soma 10 a cada `markDone` bem-sucedido)? Recomendo calcular sob demanda (`completions.length * 10`) — mantém a mesma filosofia "sem estado derivado" das perguntas 4 e 10, e como pontos são só `10 * quantidade de completions únicos`, é trivial e sempre consistente.

**Iago:** Sob demanda também, `completions.length * 10`. Consistência com o resto, gosto de manter tudo derivado de uma fonte única de verdade.

## Pergunta 15
**Agente:** Onde isso vai ser exibido pro usuário nesta primeira versão — já vamos expor uma função tipo `printSummary()`/CLI output mostrando pontos totais + streak de cada hábito, ou por enquanto a feature fica só na camada de dados (funções exportadas em `habit.ts`) sem UI/CLI ainda, e exibição fica pra depois? Recomendo só camada de dados por agora — sem saber ainda se a interface final é CLI, terminal UI ou algo web, não vale a pena acoplar uma exibição específica; a função `getStreakInfo` e `getTotalPoints` já são suficientes pra qualquer camada de apresentação consumir depois.

**Iago:** Só camada de dados por enquanto, sem UI. Ainda nem decidi como vou expor isso (CLI ou algo web), não quero acoplar agora.

## Pergunta 16
**Agente:** Última coisa: vamos escrever testes cobrindo os casos de borda que definimos (streak vivo com último completion "ontem", streak quebrado com gap de 2+ dias, idempotência de `markDone` no mesmo dia, recorde diferente do streak atual) antes de implementar, seguindo TDD? Recomendo sim — esses casos de borda de data são exatamente o tipo de lógica onde bugs silenciosos aparecem, e ter os testes escritos primeiro trava o comportamento que acabamos de decidir aqui.

**Iago:** Sim, bora de TDD nisso. Esses casos de data são traiçoeiros, quero os testes travando o comportamento antes de mexer no código.

## Entendimento compartilhado

- **Pontos**: valor fixo de 10 pontos por `markDone` bem-sucedido (não idempotente não conta pontos de novo). Total é global do usuário (não por hábito), calculado sob demanda como `completions.length * 10` via `getTotalPoints()`. Pontos são permanentes — nunca diminuem, mesmo quando um streak quebra. Sem multiplicador por streak longo nesta versão.
- **Idempotência**: chamar `markDone` mais de uma vez para o mesmo hábito no mesmo dia não cria nova entrada em `completions` nem soma pontos extras.
- **Streak**: por hábito (não existe streak "geral" cruzando todos os hábitos). Quebra no primeiro dia perdido, sem tolerância. Considerado "vivo" se o último `completion` for hoje ou ontem (evita zerar antes do fim do dia); só é tratado como quebrado se o último completion for anterior a ontem. Calculado sob demanda, sem job agendado e sem campo persistido/denormalizado — sempre derivado de `completions`.
- **Recorde (best streak)**: maior sequência consecutiva já alcançada historicamente (pode ser diferente do streak atual, ou igual se o atual for o maior). Também calculado sob demanda, sem persistência separada.
- **API**: uma função única `getStreakInfo(habitId: string): { current: number; best: number }` (evita percorrer `completions` duas vezes) e uma função `getTotalPoints(): number`.
- **Escopo desta versão**: só camada de dados em `habit.ts` — sem UI/CLI de exibição ainda, isso fica para uma etapa futura quando a interface (CLI, TUI, web) for decidida.
- **Processo**: implementação seguirá TDD, com testes cobrindo os casos de borda discutidos (streak vivo com último completion ontem, streak quebrado com gap de 2+ dias, idempotência de `markDone` no mesmo dia, e recorde diferente do streak atual) escritos antes do código de produção.
