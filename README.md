# Efetivado

Vagas de emprego reais, de várias fontes, com busca, filtros e mapa. O site é feito só de arquivos prontos: a busca roda no navegador de quem visita, sem servidor, cadastro ou banco de dados.

## Como funciona

1. Três vezes por dia, o GitHub Actions (`.github/workflows/publicar.yml`) consulta as fontes, classifica as vagas e monta o site.
2. Se uma fonte falhar, valem por até 3 dias as vagas da coleta anterior. Se vierem poucas vagas no total, nada é publicado e o site continua como estava.
3. As vagas não entram no histórico do repositório: vão direto para o site.

Atenção: o GitHub desliga a atualização automática de repositórios públicos após 60 dias sem alterações no código. Para religar, abra **Actions**, escolha a rotina e clique em **Enable workflow**.

## Fontes

Greenhouse, Lever, Ashby, SmartRecruiters, Teamtailor, Himalayas, Arbeitnow, Jobicy, Remotive, Remote OK e os dados abertos das Agências do Trabalhador do Espírito Santo (Setades, licença CC-BY). As regras de cada uma estão em `coleta/fontes.ts`. As vagas pertencem a quem as publicou. Quem copiar este projeto precisa cumprir essas regras por conta própria.

## Rodar no computador

Precisa do Node 22 ou mais novo.

```
npm ci
npm run coletar
npm run build
npm run ver
```

Antes do `npm run build`, defina `BASE=/efetivado`, o mesmo caminho usado no GitHub Pages.

`npm test` roda os testes, sem internet.
