/** Lista leve das fontes, usada no navegador. As consultas ficam em coleta/fontes.ts. */
export type FonteInfo = { id: string; nome: string; site: string; completa?: boolean };
export const FONTES: FonteInfo[] = [
  { id: 'greenhouse', nome: 'Greenhouse', site: 'https://www.greenhouse.com', completa: true },
  { id: 'lever', nome: 'Lever', site: 'https://www.lever.co', completa: true },
  { id: 'ashby', nome: 'Ashby', site: 'https://www.ashbyhq.com', completa: true },
  { id: 'smartrecruiters', nome: 'SmartRecruiters', site: 'https://www.smartrecruiters.com', completa: true },
  { id: 'teamtailor', nome: 'Teamtailor', site: 'https://www.teamtailor.com', completa: true },
  { id: 'espiritosanto', nome: 'Agências do Trabalhador (ES)', site: 'https://dados.es.gov.br/dataset/vagas-de-emprego' },
  { id: 'himalayas', nome: 'Himalayas', site: 'https://himalayas.app' },
  { id: 'arbeitnow', nome: 'Arbeitnow', site: 'https://www.arbeitnow.com' },
  { id: 'jobicy', nome: 'Jobicy', site: 'https://jobicy.com' },
  { id: 'remotive', nome: 'Remotive', site: 'https://remotive.com' },
  { id: 'remoteok', nome: 'Remote OK', site: 'https://remoteok.com' },
];
