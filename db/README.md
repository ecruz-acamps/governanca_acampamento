# Banco de dados

Projeto Supabase `governanca-spp` (ref `dftjwjnctawugdadnqlq`, região sa-east-1). Aplique as migrações em ordem
numérica e **antes** de publicar o código que depende delas. Nunca coloque a senha do banco em conversa ou arquivo.

| Migração | O que faz |
|---|---|
| 001 | Base: associados, assembleias, mandatos, financeiro, patrimônio etc., com auditoria (sem `senha_hash`) e RLS |
| 002 | Usuários, papéis e log de acessos |
| 003 | Geração de obrigações do calendário |
| 004 | Senha própria (hash Argon2id) |
| 005 | Uso único do token de SSO |
| 006 | Eleições: candidaturas, voto secreto e apuração |
| 007 | Recuperação de senha (`gov.reset_senha`, token só como hash) |
| 008 | Conselho Geral e missões (Art. 25 e 26): uma designação aberta por associado, coordenador aprovado antes de a missão iniciar |
| 009 | Superadmin (único que apaga usuários) e a função `gov.resetar_sistema` |
| 010 | Coordenador e auxiliares de missão que não são associados (nome livre) |
| 011 | Divisão de fichas por núcleo: núcleos, distribuições, pré-fichas e reserva |
| 012 | Os núcleos (Palhoça por paróquia) e a separação dentro/fora da Arquidiocese |
| 013 | Distribuição de fichas ligada a uma missão |
| 014 | Núcleo Santa Rosa / Armazém |
| 015 | Área de patrimônio do usuário (só a da secretaria acessa as fichas) |
| 016 | Integração de pré-fichas: código externo do núcleo e histórico de sincronizações da API |
| 017 | Patrimônio por área: cada coordenador só enxerga e altera os bens da sua área (trava também no banco) |
| 018 | Dados das fichas em PDF (nº da missão, datas, valor, PIX, contato, nº inicial) na distribuição |
| 019 | Peso das pré-fichas de fora da Arquidiocese (menor que o das de dentro) na divisão das fichas |
| 020 | Tabela de configurações do sistema (menu Configurações); o peso passa a ser uma configuração global |
| 021 | Fichas mínimas por núcleo (Anitápolis recebe no mínimo 10, e mais se a proporção der mais) |
| 022 | Cadezão: papel `coord_associacao` e as avaliações individuais dos servos recebidas do Quadrante (sem auditoria de propósito) |
| 023 | Estatuto 2026 (parte 1): novos valores de enum (cargos e papéis da Coordenação Geral, medidas e motivos do Art. 8, dissolução) |
| 024 | Estatuto 2026 (parte 2): categorias (fundador/efetivo), forania, condição eclesial, regras de mandato e candidatura (Arts. 14, 16, 17, 30), maioria de 70% (Art. 12), remoção das travas que passaram ao Regimento (edital de 30 dias, recurso em 5 dias, eleição até 30/11), obrigações recalculadas. **Rode a 023 antes, em execução separada** |

Ao recriar do zero use 001, depois 002 e 004, e troque `fn_auditar` para remover `senha_hash` do JSON auditado.

## Nota (on-premises)

A `002_acesso.sql` só cria o bucket em `storage.buckets` se o schema `storage` existir (Supabase). Em Postgres comum (instalação on-premises) esse passo é ignorado; as migrações são aplicadas por `onprem/migrar.sh`.
