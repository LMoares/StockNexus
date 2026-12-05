using MediatR;
using StockNexusAPI.Application.DTOs.Requests;
using StockNexusAPI.Domain.Enums;
using System.ComponentModel.DataAnnotations;

namespace StockNexusAPI.Application.Features.ProductRequest.Queries.GetEmployeeProductRequests
{
    public class GetEmployeeProductRequestsQuery : IRequest<IReadOnlyList<ProductRequestDto>>
    {
        public RequestStatus? StatusFilter { get; set; }
        [Range(1, int.MaxValue / 100)]
        public int PageNumber { get; set; } = 1;
        [Range(1, 100)]
        public int PageSize { get; set; } = 10; // 10 items per page by default
        
    }
}
