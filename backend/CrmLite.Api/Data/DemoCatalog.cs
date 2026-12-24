using CrmLite.Api.Domain;

namespace CrmLite.Api.Data;

/// <summary>Textos dos dados de demonstração. Pessoas e empresas são fictícias.</summary>
internal static class DemoCatalog
{
    internal record CompanyEntry(
        string Name, string TradeName, string Segment, string Address, string City, string State, string Ddd,
        string Contact, string Position, string? SecondContact = null, string? SecondPosition = null);

    internal record PersonEntry(string Name, string Segment, string Address, string City, string State, string Ddd);

    internal record LeadEntry(string Name, string? Company, string Ddd, LeadSource Source, string Notes);

    internal record Offer(string Title, int MinValue, int MaxValue, string Notes);

    internal record AppointmentEntry(AppointmentType Type, string Title, int Minutes, string? Location);

    public static readonly string[] Sellers = ["Camila Duarte", "Rafael Nogueira", "Juliana Prates", "Thiago Bastos"];

    public static readonly CompanyEntry[] Companies =
    [
        new("Padaria Trigo Dourado Ltda", "Trigo Dourado", "Alimentação", "Rua das Acácias, 214", "Campinas", "SP", "19", "Marta Siqueira", "Proprietária", "Diego Siqueira", "Gerente"),
        new("Clínica Bem Viver Serviços Médicos Ltda", "Clínica Bem Viver", "Saúde", "Avenida do Contorno, 1820", "Belo Horizonte", "MG", "31", "Dra. Helena Fontoura", "Diretora clínica", "Paulo Resende", "Administrador"),
        new("Oficina Rota Sul Mecânica Ltda", "Rota Sul", "Automotivo", "Rua Voluntários, 903", "Porto Alegre", "RS", "51", "Everton Machado", "Sócio"),
        new("Colégio Horizonte Azul Ltda", "Horizonte Azul", "Educação", "Rua Marechal Hermes, 77", "Curitiba", "PR", "41", "Silvana Kowalski", "Diretora", "André Lemes", "Coordenador de TI"),
        new("Construtora Pedra Alta S.A.", "Pedra Alta", "Construção", "Avenida T-9, 3050", "Goiânia", "GO", "62", "Marcelo Tavares", "Diretor comercial", "Priscila Campos", "Compras"),
        new("Pousada Mar de Dentro Ltda", "Mar de Dentro", "Turismo", "Praia do Forte, 12", "Florianópolis", "SC", "48", "Renata Vieira", "Proprietária"),
        new("Farmácia Vida Plena Ltda", "Vida Plena", "Saúde", "Rua João Pessoa, 455", "Recife", "PE", "81", "Otávio Lins", "Farmacêutico responsável"),
        new("Moda Aurora Confecções Ltda", "Aurora", "Vestuário", "Rua Alencar Araripe, 610", "Fortaleza", "CE", "85", "Bianca Holanda", "Sócia", "Lívia Holanda", "Marketing"),
        new("Agropecuária Serra Verde Ltda", "Serra Verde", "Agronegócio", "Rodovia BR-050, km 71", "Uberlândia", "MG", "34", "Joaquim Barcelos", "Gerente"),
        new("Transportadora Via Norte Ltda", "Via Norte", "Logística", "Avenida Torquato Tapajós, 5200", "Manaus", "AM", "92", "Sebastião Amorim", "Diretor de operações", "Kátia Amorim", "Financeiro"),
        new("Restaurante Panela de Barro Ltda", "Panela de Barro", "Alimentação", "Rua Fonte do Boi, 38", "Salvador", "BA", "71", "Ivone Sacramento", "Proprietária"),
        new("Academia Corpo em Movimento Ltda", "Corpo em Movimento", "Esportes", "Rua Augusta, 2290", "São Paulo", "SP", "11", "Leandro Pacheco", "Gerente", "Tatiana Rocha", "Coordenadora"),
        new("Móveis Canto Nobre Indústria Ltda", "Canto Nobre", "Móveis e decoração", "Rua Planalto, 140", "Bento Gonçalves", "RS", "54", "Vitor Zanella", "Diretor industrial"),
        new("Pet Shop Focinho Feliz Ltda", "Focinho Feliz", "Pet", "Rua Conde de Bonfim, 731", "Rio de Janeiro", "RJ", "21", "Carolina Mesquita", "Sócia"),
        new("Contábil Exata Assessoria Ltda", "Contábil Exata", "Serviços contábeis", "Rua XV de Novembro, 512", "Blumenau", "SC", "47", "Rogério Hoffmann", "Contador"),
        new("Ótica Olhar Claro Ltda", "Olhar Claro", "Varejo", "Avenida Paulista, 1009", "São Paulo", "SP", "11", "Patrícia Yamada", "Gerente"),
        new("Imobiliária Chave da Barra Ltda", "Chave da Barra", "Imobiliário", "Avenida das Américas, 4430", "Rio de Janeiro", "RJ", "21", "Fernando Quintela", "Corretor responsável", "Débora Quintela", "Marketing"),
        new("Gráfica Tinta Fresca Ltda", "Tinta Fresca", "Gráfico", "Rua Silva Jardim, 260", "Ribeirão Preto", "SP", "16", "Adriano Belmonte", "Proprietário"),
        new("Cooperativa Café da Mantiqueira", "Café da Mantiqueira", "Agronegócio", "Praça da Matriz, 5", "Poços de Caldas", "MG", "35", "Célia Junqueira", "Presidente", "Murilo Paiva", "Comercial"),
        new("Eletro Potiguar Comércio Ltda", "Eletro Potiguar", "Varejo", "Avenida Prudente de Morais, 1880", "Natal", "RN", "84", "Gilson Medeiros", "Comprador"),
        new("Studio Linha Reta Arquitetura Ltda", "Linha Reta", "Arquitetura", "SCLN 206, bloco B, sala 14", "Brasília", "DF", "61", "Natália Brandão", "Arquiteta sócia"),
        new("Laticínios Vale do Ipê Ltda", "Vale do Ipê", "Alimentação", "Estrada do Ipê, km 4", "Juiz de Fora", "MG", "32", "Wagner Coutinho", "Gerente industrial"),
        new("Escola de Idiomas Ponte Livre Ltda", "Ponte Livre", "Educação", "Avenida Jerônimo Monteiro, 325", "Vitória", "ES", "27", "Simone Barreto", "Coordenadora"),
    ];

    public static readonly PersonEntry[] People =
    [
        new("Beatriz Antunes Moreira", "Consultoria", "Rua Oscar Freire, 88, ap. 52", "São Paulo", "SP", "11"),
        new("Henrique Sampaio Lobo", "Fotografia", "Rua da Aurora, 1025", "Recife", "PE", "81"),
        new("Luciana Peixoto Reis", "Nutrição", "Rua Goitacazes, 340, sala 8", "Belo Horizonte", "MG", "31"),
        new("Marcos Vinícius Azevedo", "Advocacia", "Rua Barão do Rio Branco, 63", "Curitiba", "PR", "41"),
        new("Sônia Regina Couto", "Artesanato", "Rua Halfeld, 501", "Juiz de Fora", "MG", "32"),
    ];

    public static readonly Offer[] Offers =
    [
        new("Site institucional", 4_500, 12_000, "Precisa de versão para celular e formulário de contato."),
        new("Loja virtual", 14_000, 38_000, "Integração com estoque e meios de pagamento."),
        new("Suporte mensal de TI (12 meses)", 9_600, 28_800, "Atendimento remoto e uma visita por mês."),
        new("Implantação de sistema de gestão", 18_000, 65_000, "Migrar cadastros da planilha atual."),
        new("Identidade visual", 3_200, 9_500, "Logotipo, papelaria e guia de uso da marca."),
        new("Gestão de redes sociais (6 meses)", 7_200, 18_000, "Doze publicações por mês e relatório."),
        new("Treinamento da equipe de vendas", 2_800, 8_400, "Duas turmas, presencial."),
        new("Renovação da rede e do Wi-Fi", 6_000, 24_000, "Vistoria técnica incluída na proposta."),
        new("Backup em nuvem", 2_400, 7_800, "Cópia diária e teste de restauração trimestral."),
        new("Aplicativo de agendamento", 22_000, 58_000, "Lembrete automático para os clientes finais."),
        new("Campanha de anúncios on-line", 5_000, 16_000, "Verba de mídia paga à parte."),
        new("Consultoria em LGPD", 8_000, 21_000, "Diagnóstico, adequação de contratos e orientação à equipe."),
    ];

    public static readonly string[] LostReasons =
        ["Preço acima do orçamento", "Fechou com concorrente", "Projeto adiado", "Sem retorno do cliente"];

    public static readonly LeadEntry[] Leads =
    [
        new("Aline Ferraz", "Doceria Ponto de Açúcar", "19", LeadSource.Instagram, "Viu o portfólio no Instagram e perguntou o preço de uma loja virtual."),
        new("Bruno Carvalhal", "Barbearia Navalha de Ouro", "11", LeadSource.WhatsApp, "Quer um sistema simples de agendamento."),
        new("Cláudia Meireles", "Meireles Advocacia", "21", LeadSource.Referral, "Indicação da Contábil Exata. Interesse em adequação à LGPD."),
        new("Daniel Sobral", null, "81", LeadSource.Website, "Preencheu o formulário pedindo orçamento de site pessoal."),
        new("Eliane Furtado", "Floricultura Jardim de Maio", "31", LeadSource.Google, "Precisa aparecer melhor nas buscas da região."),
        new("Fábio Rangel", "Rangel Autopeças", "51", LeadSource.ColdCall, "Aceitou receber uma apresentação por e-mail."),
        new("Gabriela Pontes", "Espaço Zen Estética", "41", LeadSource.Instagram, "Pediu ideias para as redes sociais do espaço."),
        new("Hugo Valadares", "Valadares Engenharia", "62", LeadSource.Event, "Conversamos no estande da feira de construção."),
        new("Isabela Torres", "Ateliê Torres", "85", LeadSource.Website, "Quer vender as peças pela internet até o fim do semestre."),
        new("Jorge Nunes", "Mercadinho Bom Vizinho", "71", LeadSource.WhatsApp, "Controla o estoque no caderno e quer informatizar."),
        new("Karina Lacerda", "Lacerda Eventos", "48", LeadSource.Referral, "Indicação da Pousada Mar de Dentro."),
        new("Lucas Tibério", null, "11", LeadSource.Google, "Abrindo uma cafeteria; precisa de marca e site."),
        new("Mônica Seabra", "Creche Pequenos Passos", "27", LeadSource.Website, "Pergunta se atendemos escolas pequenas."),
        new("Nelson Abreu", "Abreu Transportes", "92", LeadSource.ColdCall, "Computadores antigos; pediu visita técnica."),
        new("Olívia Prado", "Prado & Filhos Vinhos", "54", LeadSource.Event, "Interesse em loja virtual para o clube de assinatura."),
        new("Pedro Aguiar", "Aguiar Climatização", "84", LeadSource.Google, "Quer campanha antes do verão."),
        new("Raquel Moura", "Clínica Veterinária Quatro Patas", "16", LeadSource.Instagram, "Gostou do trabalho feito para a Focinho Feliz."),
        new("Samuel Teles", "Teles Marcenaria", "47", LeadSource.WhatsApp, "Mandou fotos dos móveis para montar um catálogo."),
        new("Tereza Cordeiro", "Pensão da Tereza", "35", LeadSource.Referral, "Quer receber reservas pelo site."),
        new("Ulisses Prata", "Prata Contabilidade", "61", LeadSource.Website, "Avaliando troca do suporte de TI."),
        new("Vanessa Lobato", "Lobato Cosméticos", "91", LeadSource.Instagram, "Tem cerca de 200 produtos para cadastrar."),
        new("William Freitas", null, "31", LeadSource.Other, "Ligou pedindo informações gerais."),
        new("Yara Benevides", "Escola de Dança Compasso", "21", LeadSource.Google, "Quer matrículas e pagamentos pela internet."),
        new("Zuleica Martins", "Martins Uniformes", "19", LeadSource.ColdCall, "Pediu para retornar depois do balanço."),
        new("Arthur Figueira", "Hostel Trilha Certa", "24", LeadSource.Event, "Trocar o sistema de reservas atual, que cai com frequência."),
        new("Débora Pimenta", "Pimenta Buffet", "11", LeadSource.WhatsApp, "Precisa de um site com cardápio e pedido de orçamento."),
        new("Ícaro Dantas", "Dantas Bike", "83", LeadSource.Website, "Loja física com boa procura; quer vender para outros estados."),
        new("Letícia Sampaio", "Sampaio Odontologia", "41", LeadSource.Referral, "Indicação da Clínica Bem Viver."),
        new("Otto Wagner Krause", "Cervejaria Krause", "47", LeadSource.Event, "Quer refazer os rótulos e o site."),
        new("Poliana Guedes", "Brechó Segunda Volta", "85", LeadSource.Instagram, "Vende por mensagem e perde pedidos."),
    ];

    /// <summary>{0} é o nome do contato e {1} o que está sendo negociado.</summary>
    public static readonly (InteractionType Type, string Content)[] Conversations =
    [
        (InteractionType.Call, "Liguei para {0}. Gostou da ideia de {1} e pediu uma proposta por escrito até o fim da semana."),
        (InteractionType.WhatsApp, "{0} mandou mensagem perguntando sobre o prazo de entrega. Respondi que começamos em até dez dias após o aceite."),
        (InteractionType.Email, "Enviei a proposta de {1} com duas opções de pagamento: à vista com desconto ou em três parcelas."),
        (InteractionType.Meeting, "Reunião com {0} para levantar as necessidades. O principal incômodo hoje é o retrabalho com planilhas."),
        (InteractionType.Note, "Quem decide é {0}, mas o financeiro também precisa aprovar. Vale incluir os dois na próxima conversa."),
        (InteractionType.Call, "Tentei falar com {0} e caiu na caixa postal. Volto a ligar amanhã cedo."),
        (InteractionType.WhatsApp, "Mandei exemplos de trabalhos parecidos. {0} disse que vai mostrar à equipe e me dá um retorno."),
        (InteractionType.Email, "{0} pediu referências de outros clientes. Encaminhei três contatos que autorizaram a indicação."),
        (InteractionType.Meeting, "Apresentei a proposta de {1}. Boa receptividade; pediram para rever o valor da entrada."),
        (InteractionType.Call, "{0} contou que está comparando com outro fornecedor. Reforcei o suporte incluído depois da entrega."),
        (InteractionType.Note, "Orçamento já previsto para este semestre. Bom momento para insistir com calma."),
        (InteractionType.WhatsApp, "Combinei com {0} uma conversa rápida na próxima semana para tirar as últimas dúvidas."),
    ];

    public static readonly (InteractionType Type, string Content)[] LeadConversations =
    [
        (InteractionType.WhatsApp, "Primeiro contato feito. {0} respondeu rápido e quer entender melhor como trabalhamos."),
        (InteractionType.Call, "Conversa de dez minutos com {0}. Tem interesse, mas ainda não definiu o orçamento."),
        (InteractionType.Email, "Enviei a apresentação da empresa e perguntei o melhor horário para conversar."),
        (InteractionType.Call, "{0} confirmou que quer começar ainda neste trimestre. Vou preparar uma estimativa."),
    ];

    public static readonly (string Title, TaskPriority Priority)[] Tasks =
    [
        ("Enviar proposta revisada", TaskPriority.High),
        ("Ligar para confirmar o recebimento da proposta", TaskPriority.Normal),
        ("Cobrar retorno sobre o orçamento", TaskPriority.High),
        ("Preparar apresentação para a reunião", TaskPriority.Normal),
        ("Pedir documentos para o contrato", TaskPriority.Normal),
        ("Atualizar os dados cadastrais", TaskPriority.Low),
        ("Enviar minuta do contrato", TaskPriority.High),
        ("Agendar visita técnica", TaskPriority.Normal),
        ("Mandar exemplos de projetos parecidos", TaskPriority.Low),
        ("Verificar a satisfação depois da entrega", TaskPriority.Normal),
        ("Conferir o prazo com a equipe técnica", TaskPriority.Normal),
        ("Parabenizar pelo aniversário da empresa", TaskPriority.Low),
    ];

    public static readonly AppointmentEntry[] Appointments =
    [
        new(AppointmentType.Meeting, "Apresentação da proposta", 60, "Videochamada"),
        new(AppointmentType.Visit, "Visita técnica", 90, null),
        new(AppointmentType.Call, "Ligação de acompanhamento", 30, null),
        new(AppointmentType.Meeting, "Levantamento de necessidades", 60, "Nosso escritório"),
        new(AppointmentType.Meeting, "Negociação de valores", 45, "Videochamada"),
        new(AppointmentType.Call, "Alinhamento do cronograma", 30, null),
        new(AppointmentType.Visit, "Entrega e treinamento inicial", 90, null),
        new(AppointmentType.Other, "Café com o cliente", 60, "Cafeteria próxima ao cliente"),
    ];
}
