using MediatR;
using Microsoft.EntityFrameworkCore;
using FluentValidation;
using FluentValidation.Results;
using StockNexusAPI.Domain.Enums;
using StockNexusAPI.Infrastructure.Persistence;
namespace StockNexusAPI.Application.Features.User.Commands.RegisterUser
{
    public class RegisterUserCommandHandler : IRequestHandler<RegisterUserCommand, Unit>
    {
        private readonly ApplicationDbContext _context;

        public RegisterUserCommandHandler(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<Unit> Handle(RegisterUserCommand request, CancellationToken token)
        {
            if (request.ManagerId is int managerId && !await _context.Users
                .AnyAsync(u => u.Id == managerId && u.Role == UserRole.Manager, token))
            {
                throw new ValidationException([new ValidationFailure(nameof(request.ManagerId), "Enter the ID of an existing manager.")]);
            }

            var user = new Domain.Entities.User
            {
                Email = request.Email.ToLower(),
                FirstName = request.FirstName,
                LastName = request.LastName,
                Role = request.Role,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
                ManagerId = request.ManagerId
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync(token);

            return Unit.Value;
        }
    }
}
