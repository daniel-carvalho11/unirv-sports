import { BadRequestException, ValidationError } from '@nestjs/common';

// Mensagem padrão em português para validações que não definem `message` no DTO
const FALLBACK = 'Valor inválido.';

function collect(
  errors: ValidationError[],
  prefix = '',
  fields: Record<string, string> = {},
) {
  for (const error of errors) {
    const path = prefix ? `${prefix}.${error.property}` : error.property;
    const messages = Object.values(error.constraints ?? {});
    if (messages.length) fields[path] = messages[0] ?? FALLBACK;
    if (error.children?.length) collect(error.children, path, fields);
  }
  return fields;
}

// Resposta 400 com `fields` ({ email: 'Informe um e-mail válido.' }) para o front marcar o campo errado.
// `message` continua sendo a lista de mensagens, então quem já lia esse formato segue funcionando.
export function validationExceptionFactory(errors: ValidationError[]) {
  const fields = collect(errors);
  return new BadRequestException({
    statusCode: 400,
    error: 'Bad Request',
    message: Object.values(fields),
    fields,
  });
}
