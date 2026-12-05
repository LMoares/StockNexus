using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using StockNexusAPI.Application.Features.User.Commands.LoginUser;
using StockNexusAPI.Application.Features.User.Commands.RegisterUser;

namespace StockNexusAPI.API.Controllers
{
    [ApiController]
    [Route("api/")]
    [EnableRateLimiting("StrictAuthPolicy")]
    public class AuthController : ControllerBase
    {
        private readonly IMediator _mediator;

        public AuthController(IMediator mediator)
        {
            _mediator = mediator;
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginUserCommand command, CancellationToken token)
        {
            try
            {
                var jwtToken = await _mediator.Send(command, token);
                return Ok(new { Token = jwtToken });
            }
            catch (UnauthorizedAccessException)
            {
                return Problem(statusCode: StatusCodes.Status401Unauthorized, detail: "Invalid email or password.");
            }
        }
    }
 }
