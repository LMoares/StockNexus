using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using StockNexusAPI.Application.Features.ProductRequest.Queries.GetEmployeeProductRequests;
using StockNexusAPI.Application.Features.ProductRequest.Queries.GetManagerProductRequests;
using StockNexusAPI.Application.Features.Request.Commands.CreateRequest;
using StockNexusAPI.Application.Features.Request.Commands.ReviewRequest;
using StockNexusAPI.Application.Features.Request.Queries.GetRequestById;

namespace StockNexusAPI.API.Controllers
{
    [ApiController]
    [Route("api/productRequests")]
    [EnableRateLimiting("StandardApiPolicy")]
    public class ProductRequestsController : ControllerBase
    {
        private readonly IMediator _mediator;

        public ProductRequestsController(IMediator mediator)
        {
            _mediator = mediator;
        }

        [HttpPost]
        [Authorize(Roles = "Employee")]
        public async Task<IActionResult> Create([FromBody] CreateRequestCommand command, CancellationToken token)
        {
            var result = await _mediator.Send(command, token);
            return CreatedAtAction(nameof(GetById), new {id = result}, new { Id = result});
        }

        [HttpPut]
        [Authorize(Roles = "Manager")]
        public async Task<IActionResult> Review([FromBody] ReviewRequestCommand command, CancellationToken token)
        {
            await _mediator.Send(command, token);
            return NoContent();
        }

        [HttpGet("employee")]
        [Authorize(Roles = "Employee")]
        public async Task<IActionResult> GetEmployeeRequests([FromQuery] GetEmployeeProductRequestsQuery query, CancellationToken token)
        {
            var result = await _mediator.Send(query, token);
            return Ok(result);
        }

        [HttpGet("manager")]
        [Authorize(Roles = "Manager")]
        public async Task<IActionResult> GetManagerRequests([FromQuery] GetManagerProductRequestsQuery query, CancellationToken token)
        {
            var result = await _mediator.Send(query, token);
            return Ok(result);
        }

        [HttpGet("{id}")]
        [Authorize(Roles = "Admin, Manager, Employee")]
        public async Task<IActionResult> GetById([FromRoute] int id, CancellationToken token)
        {
            var result = await _mediator.Send(new GetProductRequestByIdQuery { Id = id }, token);
            return result == null ? NotFound() : Ok(result);
        }
    }
}
