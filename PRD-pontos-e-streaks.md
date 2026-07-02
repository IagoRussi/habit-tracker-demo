# PRD: Sistema de pontos e streaks

## Problem Statement

O usuário do Habit Tracker cadastra hábitos e marca quando os completa, mas não tem nenhum retorno motivacional além da lista de datas completadas. Não existe forma de ver quantos pontos acumulou ao longo do tempo, nem de saber se está numa sequência de dias consecutivos cumprindo um hábito específico, nem qual foi a sua melhor sequência histórica. Sem esse feedback, fica difícil enxergar progresso e sentir a pressão positiva de "não quebrar a corrente", que é justamente o que motiva a manter um hábito no dia a dia.

## Solution

Adicionar uma camada de gamificação simples ao `habit.ts`: cada vez que um hábito é marcado como feito pela primeira vez no dia, o usuário ganha uma quantidade fixa de pontos que se acumulam num total global. Além disso, cada hábito passa a ter um streak (sequência de dias consecutivos completados) calculado sob demanda a partir do histórico de completions, junto com o recorde histórico daquele streak. Toda essa lógica é derivada dos dados já existentes (sem novos campos persistidos e sem jobs agendados), e fica só na camada de dados nesta primeira versão — sem exibição em UI ou CLI ainda.

## User Stories

1. Como um usuário do habit tracker, eu quero ganhar pontos toda vez que marco um hábito como feito, para que eu sinta uma recompensa imediata por manter a consistência.
2. Como um usuário do habit tracker, eu quero que cada hábito completado valha sempre a mesma quantidade fixa de pontos, para que o sistema seja simples e previsível, sem precisar configurar "dificuldade" por hábito.
3. Como um usuário do habit tracker, eu quero ver meus pontos como um total único e global, para que eu tenha um único número acumulado representando meu progresso geral, já que uso o app sozinho.
4. Como um usuário do habit tracker, eu quero que meus pontos nunca diminuam, para que perder um streak não me penalize duas vezes pelo mesmo erro.
5. Como um usuário do habit tracker, eu quero que marcar o mesmo hábito como feito mais de uma vez no mesmo dia não gere pontos duplicados, para que cliques repetidos ou bugs de interface não inflem meu total artificialmente.
6. Como um usuário do habit tracker, eu quero que marcar o mesmo hábito como feito mais de uma vez no mesmo dia não crie registros duplicados de conclusão, para que meu histórico de completions permaneça correto e confiável.
7. Como um usuário do habit tracker, eu quero acompanhar minha sequência atual de dias consecutivos completando um hábito específico, para que eu sinta a pressão positiva de manter a corrente viva.
8. Como um usuário do habit tracker, eu quero que cada hábito tenha seu próprio streak independente dos demais, para que meu progresso em "beber água" não se misture com meu progresso em "ler".
9. Como um usuário do habit tracker, eu quero que meu streak seja zerado assim que eu perder um único dia sem marcar o hábito, para que eu sinta a mesma pressão de não falhar que existe em apps de sequência conhecidos.
10. Como um usuário do habit tracker, eu quero que meu streak não seja mostrado como quebrado antes de eu ter tido a chance de marcar o hábito no dia de hoje, para que eu não seja punido injustamente logo cedo pela manhã.
11. Como um usuário do habit tracker, eu quero que meu streak continue sendo considerado "vivo" se o último dia completado foi hoje ou ontem, para que o cálculo reflita de forma justa que o dia de hoje ainda não terminou.
12. Como um usuário do habit tracker, eu quero que meu streak seja considerado quebrado apenas quando o último dia completado for anterior a ontem, para que a regra de "vivo ou quebrado" seja clara e consistente.
13. Como um usuário do habit tracker, eu quero que o streak seja calculado a partir do meu histórico de conclusões sempre que eu o consultar, para que ele nunca fique dessincronizado de um campo guardado separadamente.
14. Como um usuário do habit tracker, eu quero ver o recorde de streak que já alcancei em cada hábito, para que eu tenha uma meta pessoal a superar além da minha sequência atual.
15. Como um usuário do habit tracker, eu quero que o recorde considere a maior sequência consecutiva que eu já tive historicamente, mesmo que ela já tenha sido quebrada depois, para que meu melhor desempenho de todos os tempos fique registrado.
16. Como um usuário do habit tracker, eu quero que meu recorde seja atualizado automaticamente quando meu streak atual ultrapassar o recorde anterior, para que eu sempre veja o valor mais alto já alcançado sem precisar de nenhuma ação manual.
17. Como um usuário do habit tracker, eu quero consultar a sequência atual e o recorde de um hábito em uma única chamada, para que eu não precise processar o histórico de conclusões duas vezes para obter as duas informações.
18. Como um usuário do habit tracker, eu quero consultar meu total de pontos a qualquer momento, para que eu saiba meu progresso acumulado sem precisar somar nada manualmente.
19. Como um usuário do habit tracker, eu quero que meu total de pontos seja sempre derivado diretamente do meu histórico de conclusões, para que o valor exibido nunca fique inconsistente com os hábitos que de fato completei.
20. Como um usuário do habit tracker, eu quero que o sistema de pontos e streaks funcione sem depender de nenhum processo rodando em segundo plano (como um job à meia-noite), para que o comportamento seja simples, prevísivel e fácil de testar.
21. Como um desenvolvedor mantendo o habit tracker, eu quero que a lógica de pontos e streaks fique isolada na camada de dados, para que eu possa decidir depois, sem retrabalho, se a exibição será via CLI, terminal ou interface web.
22. Como um desenvolvedor mantendo o habit tracker, eu quero que os casos de borda de datas (streak vivo com último completion ontem, streak quebrado com múltiplos dias de gap, idempotência de marcação no mesmo dia, e recorde diferente do streak atual) estejam cobertos por testes escritos antes da implementação, para que essa lógica traiçoeira de datas não introduza bugs silenciosos.
23. Como um usuário do habit tracker, eu quero que hábitos sem nenhuma conclusão registrada tenham streak atual e recorde iguais a zero, para que a informação exibida seja coerente mesmo para hábitos recém-criados.

## Implementation Decisions

- Toda a lógica desta feature vive no mesmo módulo de dados que já contém `createHabit`, `listHabits`, `markDone` e `getCompletions` — não há novos módulos.
- `markDone` passa a ser idempotente por dia: se já existir uma conclusão para o mesmo `habitId` na mesma data, uma nova chamada não deve criar uma segunda entrada em `completions` nem contar pontos adicionais.
- Pontos: valor fixo de 10 pontos por conclusão bem-sucedida (não idempotente) de qualquer hábito. Não há valor diferenciado por hábito e não há multiplicador de pontos por tamanho de streak nesta versão.
- Pontos são um total global do usuário (não por hábito), exposto por uma nova função `getTotalPoints(): number`, calculada sob demanda como a quantidade total de completions multiplicada por 10 — sem contador incremental separado.
- Pontos são permanentes: nunca diminuem, mesmo quando um streak é quebrado.
- Streak é sempre por hábito individual — não existe streak "geral" cruzando múltiplos hábitos do usuário.
- Streak é definido em dias corridos de calendário e calculado inteiramente sob demanda a partir das datas em `completions`, sem nenhum campo persistido/denormalizado no `Habit` e sem job agendado rodando em segundo plano.
- Regra de streak "vivo": o streak atual só é considerado quebrado se a data do completion mais recente for anterior a ontem. Se o completion mais recente for hoje ou ontem, a sequência consecutiva de dias é contada normalmente a partir dali para trás.
- Regra de streak quebrado: a primeira ausência de um dia na sequência (gap de calendário) já interrompe a contagem — não existe tolerância de dias de folga.
- Recorde (best streak): definido como a maior sequência de dias consecutivos já observada em todo o histórico de completions do hábito, incluindo sequências que já foram quebradas no passado. Se o streak atual for o maior já alcançado, o recorde é igual ao streak atual.
- Recorde também é calculado sob demanda, percorrendo todo o histórico de completions — sem persistência separada.
- Nova função `getStreakInfo(habitId: string): { current: number; best: number }` substitui a ideia de duas funções separadas (`getStreak` e `getBestStreak`), evitando percorrer `completions` duas vezes quando ambos os valores são necessários juntos.
- Hábitos sem completions retornam streak atual e recorde iguais a zero.
- Nenhuma camada de apresentação (CLI, terminal UI ou web) é construída nesta versão — a feature se limita às funções de dados exportadas.

## Testing Decisions

- Testes devem validar apenas comportamento observável pelas funções exportadas (`markDone`, `getTotalPoints`, `getStreakInfo`), não detalhes internos de como o streak é calculado.
- Seguir TDD: os testes dos casos de borda abaixo devem ser escritos antes da implementação da lógica de pontos e streaks.
- Casos de borda que precisam de cobertura:
  - Streak considerado vivo quando o último completion registrado foi ontem (não hoje).
  - Streak considerado quebrado quando existe um gap de dois ou mais dias sem completion.
  - Idempotência de `markDone`: chamar a função duas vezes para o mesmo hábito na mesma data não duplica a entrada em `completions` nem soma pontos duas vezes.
  - Recorde (best streak) diferente do streak atual, validando que uma sequência antiga e já quebrada, maior que a sequência atual, é corretamente identificada como o recorde.
  - Hábito sem nenhuma completion retornando streak atual e recorde zerados.
- Prior art: seguir o mesmo estilo de teste já esperado para as funções existentes de `habit.ts` (testes diretos sobre as funções exportadas do módulo, sem mocks de infraestrutura, já que o armazenamento atual é em memória).

## Out of Scope

- Pontos variáveis por dificuldade do hábito.
- Multiplicador de pontos por tamanho de streak.
- Pontos por-hábito (em vez de total global).
- Perda ou dedução de pontos quando um streak quebra.
- Tolerância de dias de folga no cálculo de streak (ex: perdoar 1 dia por semana).
- Streak "geral" cruzando todos os hábitos do usuário simultaneamente.
- Qualquer job ou processo agendado para recalcular ou zerar streaks automaticamente.
- Persistência de streak atual ou recorde como campos denormalizados no `Habit`.
- Qualquer camada de exibição (CLI, terminal UI ou interface web) dos pontos ou streaks.

## Further Notes

Esta feature parte do princípio de manter uma única fonte de verdade: tudo (pontos, streak atual e recorde) é sempre derivado da lista de `completions` já existente, sem estado duplicado que possa dessincronizar. A decisão de adiar a camada de apresentação foi deliberada — a interface final (CLI, TUI ou web) ainda não foi escolhida, e as funções de dados propostas (`getStreakInfo`, `getTotalPoints`) já são suficientes para qualquer camada de apresentação futura consumir sem acoplamento prévio.
