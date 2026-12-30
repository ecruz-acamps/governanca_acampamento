-- 023 · Estatuto 2026 (3º instrumento de alteração, 24/08/2026) · parte 1: novos valores de enum.
-- Rode ANTES da 024 (o Postgres só deixa usar um valor novo de enum depois que a transação que o criou termina).

-- Diretoria Executiva (Art. 16): Presidente, Coordenador Geral, Vice-Coordenador Geral, Secretário, Vice-Secretário, Tesoureiro, Vice-Tesoureiro
alter type gov.cargo add value if not exists 'coordenador_geral';
alter type gov.cargo add value if not exists 'vice_coordenador_geral';
alter type gov.cargo add value if not exists 'vice_secretario';
alter type gov.cargo add value if not exists 'vice_tesoureiro';

-- Papéis de acesso ao sistema
alter type gov.papel add value if not exists 'coordenador_geral';
alter type gov.papel add value if not exists 'vice_coordenador_geral';
alter type gov.papel add value if not exists 'vice_secretario';
alter type gov.papel add value if not exists 'vice_tesoureiro';
alter type gov.papel add value if not exists 'coord_nucleo';

-- Medidas e motivos (Art. 8): acompanhamento, advertência, suspensão ou desligamento
alter type gov.medida_disciplinar add value if not exists 'acompanhamento';
alter type gov.medida_disciplinar add value if not exists 'desligamento';

alter type gov.motivo_disciplinar add value if not exists 'pedido_proprio';
alter type gov.motivo_disciplinar add value if not exists 'atos_contrarios_finalidades';
alter type gov.motivo_disciplinar add value if not exists 'conduta_incompativel_fe';
alter type gov.motivo_disciplinar add value if not exists 'desrespeito_grave_normas';
alter type gov.motivo_disciplinar add value if not exists 'divisao_escandalo_prejuizo';
alter type gov.motivo_disciplinar add value if not exists 'abandono_prolongado';

-- Dissolução da Associação (Art. 12 IV e §2)
alter type gov.materia add value if not exists 'dissolucao_associacao';
