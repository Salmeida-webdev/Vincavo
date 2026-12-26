export const catalogData = {
  "clients": {
    "label": "Clientes",
    "singular": "Cliente",
    "icon": "users",
    "fields": [
      [
        "contact",
        "Contato"
      ],
      [
        "email",
        "E-mail"
      ],
      [
        "phone",
        "Telefone"
      ],
      [
        "address",
        "Endereço"
      ],
      [
        "lat",
        "Latitude",
        "number"
      ],
      [
        "addresses",
        "Endereços adicionais",
        "textarea"
      ],
      [
        "preferences",
        "Preferências de atendimento",
        "textarea"
      ],
      [
        "lng",
        "Longitude",
        "number"
      ],
      [
        "notes",
        "Observações",
        "textarea"
      ]
    ]
  },
  "equipment": {
    "label": "Equipamentos",
    "singular": "Equipamento",
    "icon": "cpu",
    "fields": [
      [
        "clientId",
        "Cliente",
        "ref:clients"
      ],
      [
        "type",
        "Tipo"
      ],
      [
        "manufacturer",
        "Fabricante"
      ],
      [
        "model",
        "Modelo"
      ],
      [
        "serial",
        "Número de série"
      ],
      [
        "asset",
        "Patrimônio"
      ],
      [
        "installed",
        "Instalação",
        "date"
      ],
      [
        "warranty",
        "Fim da garantia",
        "date"
      ],
      [
        "location",
        "Localização"
      ],
      [
        "accessories",
        "Acessórios",
        "textarea"
      ],
      [
        "nextMaintenance",
        "Próxima preventiva",
        "date"
      ]
    ]
  },
  "orders": {
    "label": "Ordens de serviço",
    "singular": "Ordem de serviço",
    "icon": "clipboard",
    "fields": [
      [
        "clientId",
        "Cliente",
        "ref:clients"
      ],
      [
        "equipmentId",
        "Equipamento",
        "ref:equipment"
      ],
      [
        "technician",
        "Técnico responsável",
        "user"
      ],
      [
        "priority",
        "Prioridade",
        "select:Normal|Alta|Urgente|Baixa"
      ],
      [
        "due",
        "Prazo",
        "date"
      ],
      [
        "defect",
        "Defeito informado",
        "textarea"
      ],
      [
        "diagnosis",
        "Diagnóstico",
        "textarea"
      ],
      [
        "checklist",
        "Checklist de inspeção",
        "textarea"
      ],
      [
        "measurements",
        "Medições",
        "textarea"
      ],
      [
        "recommendations",
        "Recomendações",
        "textarea"
      ],
      [
        "notes",
        "Observações internas",
        "textarea"
      ],
      [
        "rating",
        "Avaliação (1 a 5)",
        "number"
      ],
      [
        "accessories",
        "Acessórios recebidos",
        "textarea"
      ]
    ],
    "statuses": [
      "Aberta",
      "Equipamento recebido",
      "Aguardando triagem",
      "Em diagnóstico",
      "Orçamento elaborado",
      "Aguardando aprovação",
      "Orçamento aprovado",
      "Aguardando peças",
      "Em manutenção",
      "Em testes",
      "Pronta para entrega",
      "Entregue",
      "Concluída",
      "Cancelada",
      "Retorno em garantia"
    ]
  },
  "quotes": {
    "label": "Orçamentos",
    "singular": "Orçamento",
    "icon": "file",
    "fields": [
      [
        "orderId",
        "Ordem",
        "ref:orders"
      ],
      [
        "labor",
        "Mão de obra (R$)",
        "money"
      ],
      [
        "parts",
        "Peças (R$)",
        "money"
      ],
      [
        "travel",
        "Deslocamento (R$)",
        "money"
      ],
      [
        "discount",
        "Desconto (R$)",
        "money"
      ],
      [
        "validUntil",
        "Validade",
        "date"
      ],
      [
        "terms",
        "Condições de pagamento"
      ],
      [
        "warrantyDays",
        "Garantia (dias)",
        "number"
      ],
      [
        "notes",
        "Descrição",
        "textarea"
      ]
    ],
    "statuses": [
      "Rascunho",
      "Enviado",
      "Aprovado",
      "Recusado",
      "Alterações solicitadas"
    ]
  },
  "visits": {
    "label": "Agenda e despacho",
    "singular": "Visita",
    "icon": "calendar",
    "fields": [
      [
        "orderId",
        "Ordem",
        "ref:orders"
      ],
      [
        "technician",
        "Técnico",
        "user"
      ],
      [
        "start",
        "Início",
        "datetime-local"
      ],
      [
        "duration",
        "Duração (min)",
        "number"
      ],
      [
        "travelTime",
        "Deslocamento (min)",
        "number"
      ],
      [
        "address",
        "Endereço"
      ],
      [
        "notes",
        "Instruções",
        "textarea"
      ]
    ],
    "statuses": [
      "Agendada",
      "Confirmada",
      "Em deslocamento",
      "Chegou",
      "Em atendimento",
      "Finalizada",
      "Cancelada",
      "Bloqueio"
    ]
  },
  "products": {
    "label": "Estoque",
    "singular": "Peça",
    "icon": "box",
    "fields": [
      [
        "sku",
        "SKU"
      ],
      [
        "category",
        "Categoria"
      ],
      [
        "manufacturer",
        "Fabricante"
      ],
      [
        "location",
        "Localização"
      ],
      [
        "cost",
        "Custo (R$)",
        "money"
      ],
      [
        "price",
        "Preço (R$)",
        "money"
      ],
      [
        "minimum",
        "Estoque mínimo",
        "number"
      ],
      [
        "quantity",
        "Quantidade inicial",
        "number"
      ],
      [
        "unit",
        "Depósito ou carga"
      ]
    ]
  },
  "suppliers": {
    "label": "Fornecedores",
    "singular": "Fornecedor",
    "icon": "truck",
    "fields": [
      [
        "contact",
        "Contato"
      ],
      [
        "email",
        "E-mail"
      ],
      [
        "phone",
        "Telefone"
      ],
      [
        "address",
        "Endereço"
      ]
    ]
  },
  "purchases": {
    "label": "Compras",
    "singular": "Pedido de compra",
    "icon": "cart",
    "fields": [
      [
        "supplierId",
        "Fornecedor",
        "ref:suppliers"
      ],
      [
        "productId",
        "Peça",
        "ref:products"
      ],
      [
        "quantity",
        "Quantidade",
        "number"
      ],
      [
        "cost",
        "Custo unitário (R$)",
        "money"
      ],
      [
        "expected",
        "Previsão",
        "date"
      ],
      [
        "notes",
        "Cotação e observações",
        "textarea"
      ]
    ],
    "statuses": [
      "Solicitada",
      "Em cotação",
      "Aprovada",
      "Pedida",
      "Parcialmente recebida",
      "Recebida",
      "Cancelada"
    ]
  },
  "transfers": {
    "label": "Cargas móveis",
    "singular": "Transferência",
    "icon": "truck",
    "fields": [
      [
        "productId",
        "Peça",
        "ref:products"
      ],
      [
        "technician",
        "Técnico",
        "user"
      ],
      [
        "quantity",
        "Quantidade",
        "number"
      ],
      [
        "notes",
        "Observações",
        "textarea"
      ]
    ],
    "statuses": [
      "Solicitada",
      "Separada",
      "Em trânsito",
      "Recebida",
      "Devolvida"
    ]
  },
  "sales": {
    "label": "Caixa e vendas",
    "singular": "Venda",
    "icon": "wallet",
    "fields": [
      [
        "orderId",
        "Ordem",
        "ref:orders"
      ],
      [
        "amount",
        "Valor (R$)",
        "money"
      ],
      [
        "method",
        "Pagamento",
        "select:Pix|Dinheiro|Crédito|Débito|Combinado"
      ],
      [
        "notes",
        "Observações",
        "textarea"
      ]
    ],
    "statuses": [
      "Aberta",
      "Recebida",
      "Estornada"
    ]
  },
  "finance": {
    "label": "Financeiro",
    "singular": "Lançamento",
    "icon": "chart",
    "fields": [
      [
        "type",
        "Tipo",
        "select:Receita|Despesa|Conta a pagar|Conta a receber"
      ],
      [
        "amount",
        "Valor (R$)",
        "money"
      ],
      [
        "due",
        "Vencimento",
        "date"
      ],
      [
        "orderId",
        "Ordem",
        "ref:orders"
      ],
      [
        "notes",
        "Observações",
        "textarea"
      ]
    ],
    "statuses": [
      "Pendente",
      "Pago",
      "Vencido",
      "Cancelado"
    ]
  },
  "warranties": {
    "label": "Garantias",
    "singular": "Garantia",
    "icon": "shield",
    "fields": [
      [
        "orderId",
        "Ordem original",
        "ref:orders"
      ],
      [
        "equipmentId",
        "Equipamento",
        "ref:equipment"
      ],
      [
        "expires",
        "Validade",
        "date"
      ],
      [
        "coverage",
        "Cobertura",
        "textarea"
      ],
      [
        "notes",
        "Retorno e custos",
        "textarea"
      ]
    ]
  },
  "contracts": {
    "label": "Contratos",
    "singular": "Contrato",
    "icon": "file",
    "fields": [
      [
        "clientId",
        "Cliente",
        "ref:clients"
      ],
      [
        "equipmentId",
        "Equipamento",
        "ref:equipment"
      ],
      [
        "frequency",
        "Frequência (dias)",
        "number"
      ],
      [
        "next",
        "Próxima preventiva",
        "date"
      ],
      [
        "amount",
        "Mensalidade (R$)",
        "money"
      ],
      [
        "notes",
        "Serviços e limites",
        "textarea"
      ]
    ]
  },
  "devices": {
    "label": "Telemetria IoT",
    "singular": "Dispositivo",
    "icon": "activity",
    "fields": [
      [
        "equipmentId",
        "Equipamento",
        "ref:equipment"
      ],
      [
        "serial",
        "Série"
      ],
      [
        "metric",
        "Medição",
        "select:Temperatura|Consumo|Tensão|Corrente|Vibração|Pressão|Horas|Falha"
      ],
      [
        "limit",
        "Limite operacional",
        "number"
      ],
      [
        "interval",
        "Intervalo (segundos)",
        "number"
      ]
    ]
  },
  "alerts": {
    "label": "Ocorrências",
    "singular": "Ocorrência",
    "icon": "alert",
    "fields": [
      [
        "deviceId",
        "Dispositivo",
        "ref:devices"
      ],
      [
        "orderId",
        "Ordem",
        "ref:orders"
      ],
      [
        "notes",
        "Descrição",
        "textarea"
      ]
    ],
    "statuses": [
      "Aberta",
      "Em tratamento",
      "Resolvida"
    ]
  },
  "messages": {
    "label": "Notificações",
    "singular": "Mensagem",
    "icon": "bell",
    "fields": [
      [
        "clientId",
        "Cliente",
        "ref:clients"
      ],
      [
        "channel",
        "Canal",
        "select:Interno|WhatsApp simulado"
      ],
      [
        "body",
        "Mensagem",
        "textarea"
      ]
    ],
    "statuses": [
      "Pendente",
      "Processada"
    ]
  },
  "units": {
    "label": "Unidades",
    "singular": "Unidade",
    "icon": "building",
    "fields": [
      [
        "address",
        "Endereço"
      ],
      [
        "type",
        "Tipo",
        "select:Oficina|Filial|Depósito|Centro de atendimento"
      ]
    ]
  },
  "team": {
    "label": "Equipes",
    "singular": "Equipe",
    "icon": "users",
    "fields": [
      [
        "specialty",
        "Especialidade"
      ],
      [
        "unit",
        "Unidade",
        "ref:units"
      ],
      [
        "notes",
        "Observações",
        "textarea"
      ]
    ]
  },
  "movements": {
    "label": "Movimentações",
    "singular": "Movimentação",
    "icon": "box",
    "fields": []
  },
  "audit": {
    "label": "Auditoria",
    "singular": "Evento",
    "icon": "activity",
    "fields": []
  },
  "custody": {
    "label": "Coletas e entregas",
    "singular": "Movimentação de equipamento",
    "icon": "truck",
    "fields": [
      [
        "orderId",
        "Ordem",
        "ref:orders"
      ],
      [
        "equipmentId",
        "Equipamento",
        "ref:equipment"
      ],
      [
        "location",
        "Local atual"
      ],
      [
        "responsible",
        "Responsável"
      ],
      [
        "notes",
        "Conferência e assinatura",
        "textarea"
      ]
    ],
    "statuses": [
      "Coleta solicitada",
      "Coleta agendada",
      "Em transporte",
      "Recebido na oficina",
      "Em entrega",
      "Entregue"
    ]
  },
  "requests": {
    "label": "Solicitações",
    "singular": "Solicitação",
    "icon": "bell",
    "fields": [
      [
        "clientId",
        "Cliente",
        "ref:clients"
      ],
      [
        "equipmentId",
        "Equipamento",
        "ref:equipment"
      ],
      [
        "orderId",
        "Ordem",
        "ref:orders"
      ],
      [
        "type",
        "Tipo",
        "select:Manutenção|Visita|Reagendamento|Alteração|Avaliação"
      ],
      [
        "notes",
        "Descrição",
        "textarea"
      ]
    ],
    "statuses": [
      "Pendente",
      "Em análise",
      "Atendida",
      "Cancelada"
    ]
  }
};
